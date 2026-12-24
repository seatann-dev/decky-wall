import os, json, re, asyncio

# Live Wallpaper backend: persists the QAM settings / per-game / Home default blob, and shares the
# Wallpaper Engine Workshop folder with the selector page (see mirror_sync).
# Note (Decky on this device): inside Plugin methods `self` is the CLASS, so all helpers
# are module-level functions; never call self.helper().

MAX_BYTES = 1024 * 1024  # a settings blob is a few KB; refuse anything absurd
WE_APP = "431960"        # Wallpaper Engine's Steam app id: Steam names its Workshop folder after it
MIRROR_EVERY = 300       # seconds between mirror refreshes (new, updated or removed Workshop items)
_mirror_task = None


def _home():
    return os.environ.get("DECKY_USER_HOME") or os.path.expanduser("~")


def _plugin_dir():
    return os.environ.get("DECKY_PLUGIN_DIR") or os.path.dirname(os.path.abspath(__file__))


def we_sources(home):
    """Wallpaper Engine Workshop folders in every Steam library (native and flatpak Steam)."""
    roots = [os.path.join(home, ".local/share/Steam"), os.path.join(home, ".steam/steam"),
             os.path.join(home, ".var/app/com.valvesoftware.Steam/.local/share/Steam")]
    libs = []
    for r in roots:
        libs.append(r)
        try:
            with open(os.path.join(r, "steamapps", "libraryfolders.vdf"), encoding="utf-8", errors="replace") as f:
                libs += [p.replace("\\\\", "\\") for p in re.findall(r'"path"\s+"([^"]+)"', f.read())]
        except OSError:
            pass
    out = []
    for lib in libs:
        p = os.path.realpath(os.path.join(lib, "steamapps", "workshop", "content", WE_APP))
        if p not in out and os.path.isdir(p):
            out.append(p)
    return out


def _walk(root, rel=""):
    """Regular files under root as (relative path, full path); symlinks are never followed or listed."""
    try:
        entries = list(os.scandir(os.path.join(root, rel) if rel else root))
    except OSError:
        return
    for e in entries:
        r = os.path.join(rel, e.name) if rel else e.name
        if e.is_dir(follow_symlinks=False):
            yield from _walk(root, r)
        elif e.is_file(follow_symlinks=False):
            yield r, e.path


def mirror_sync(sources, dest):
    """Keep dest (<plugin>/dist/workshop/431960) as hard links of every Workshop file.

    Chrome 158+ refuses folders under ~/.local/share in its folder picker, and an upload can't be remembered.
    The selector already remembers the plugin folder, so it reads the Workshop folder from here. Hard links
    use no extra disk space. Never writes outside dest, never follows symlinks, never raises for one file.
    """
    tail = os.path.join("dist", "workshop", WE_APP)
    if not os.path.abspath(dest).endswith(os.sep + tail):
        raise ValueError("mirror must be <plugin>/" + tail)
    os.makedirs(dest, exist_ok=True)
    real = os.path.realpath(dest)
    want, owner = {}, {}
    for src in sources:
        for rel, path in _walk(src):
            item = rel.split(os.sep)[0]
            if owner.setdefault(item, src) != src:
                continue  # the same item in two libraries: the first library wins
            want.setdefault(rel, (src, path))
    res = {"sources": len(sources), "linked": 0, "kept": 0, "removed": 0, "errors": 0}
    for rel, (src, path) in sorted(want.items()):
        t = os.path.join(dest, rel)
        if not os.path.realpath(os.path.dirname(t)).startswith(real):
            res["errors"] += 1
            continue
        try:
            st = os.stat(path, follow_symlinks=False)
            if os.path.lexists(t):
                tt = os.stat(t, follow_symlinks=False)
                if (tt.st_ino, tt.st_dev) == (st.st_ino, st.st_dev):
                    res["kept"] += 1
                    continue
                os.unlink(t)  # Steam replaced the file (an update): link the new one
            os.makedirs(os.path.dirname(t), exist_ok=True)
            os.link(path, t, follow_symlinks=False)
            res["linked"] += 1
        except OSError:
            res["errors"] += 1
    for d, dirs, fs in os.walk(dest, topdown=False):  # unsubscribed items leave the mirror
        for f in fs:
            rel = os.path.relpath(os.path.join(d, f), dest)
            if rel not in want:
                try:
                    os.unlink(os.path.join(d, f))
                    res["removed"] += 1
                except OSError:
                    res["errors"] += 1
        if d != dest:
            try:
                os.rmdir(d)  # only succeeds when empty
            except OSError:
                pass
    return res


def mirror_once():
    """One refresh with Decky's paths; the result is saved for the debug log. Never raises."""
    try:
        res = mirror_sync(we_sources(_home()), os.path.join(_plugin_dir(), "dist", "workshop", WE_APP))
    except Exception as e:
        res = {"error": str(e)[:300]}
    try:
        p = os.path.join(os.path.dirname(_file()), "workshop-mirror.json")
        with open(p, "w") as f:
            json.dump(res, f)
    except Exception:
        pass
    return res


async def _mirror_loop():
    loop = asyncio.get_running_loop()
    while True:
        try:
            await loop.run_in_executor(None, mirror_once)
        except Exception:
            pass
        await asyncio.sleep(MIRROR_EVERY)


# ---- Choosing wallpapers in Game Mode (v3.3.0): the list, and two read-only file servers ------------------------
# Everything from here to _file() is new; the rest of this file is v3.2.7's, line for line (tests/frozen_test.py).
import hashlib
from urllib.parse import unquote

# Workshop videos on the same drive play from Decky's own address (dist/workshop, the links mirror_sync makes), as library
# videos always have. The rest (SD cards, own videos, converted scenes, web wallpapers, preview pictures) comes from
# http://localhost:<port>/plugins/<key>/i/<id>/<file>; "plugins" keeps the engine from taking an ID in it for a game. The key is random for every start, so a
# web site open in a browser can't guess an address and learn which wallpapers are here. Nothing is copied: files are read where
# Steam or the user keeps them. Two ports, so a web wallpaper (someone else's web page) shares an address neither with
# Decky, which hands its access key to any page on its own address, nor with the user's own videos.
PORTS = {"media": 41430, "web": 41431}  # preferred; any free port if taken
PLAYS = (".mp4", ".webm", ".m4v", ".mov")
VIDEO = PLAYS + (".avi", ".wmv", ".mkv", ".mpg", ".mpeg")
MIME = {".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/mp4", ".webm": "video/webm", ".ogv": "video/ogg", ".gif": "image/gif",
        ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".bmp": "image/bmp",
        ".ico": "image/x-icon", ".svg": "image/svg+xml", ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
        ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".wasm": "application/wasm",
        ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".m4a": "audio/mp4", ".flac": "audio/flac",
        ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".otf": "font/otf"}
ID_OK = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
CHUNK = 256 * 1024
_items, _servers, _conns = {}, {}, set()
KEY = os.urandom(9).hex()
_starting = asyncio.Lock()


def _inside(root, rel):
    """The real path of root/rel when it is a regular file inside root, else None. Links are followed first."""
    if "\0" in rel:
        return None
    base = os.path.realpath(root)
    p = os.path.realpath(os.path.join(base, rel))
    return p if p.startswith(base + os.sep) and os.path.isfile(p) else None


def _find(root, rel):
    """_inside, or the same path in another letter case: Windows wallpapers mix upper and lower case."""
    p = _inside(root, rel)
    if p:
        return p
    cur = ""
    for part in rel.split("/"):
        if part in ("", ".", ".."):
            return None
        try:
            names = os.listdir(os.path.join(root, cur))
        except OSError:
            return None
        hit = part if part in names else next((n for n in names if n.lower() == part.lower()), None)
        if hit is None:
            return None
        cur = os.path.join(cur, hit)
    return _inside(root, cur)


def _project(folder):
    try:
        p = os.path.join(folder, "project.json")
        if os.path.getsize(p) > 4 * 1024 * 1024:
            return None
        with open(p, encoding="utf-8-sig", errors="replace") as f:
            j = json.load(f)
        return j if isinstance(j, dict) else None
    except (OSError, ValueError):
        return None


def _added(path):
    try:
        return int(os.stat(path).st_mtime)
    except OSError:
        return 0


def _make(iid, folder, j, src):
    """One wallpaper from a folder with a project.json, or None when there is nothing usable in it."""
    kind = str(j.get("type") or "").lower()
    rel = str(j.get("file") or "").replace("\\", "/").lstrip("/")
    if kind not in ("video", "web", "scene"):
        return None
    if kind != "scene" and not (rel and _inside(folder, rel)):
        return None
    prev = str(j.get("preview") or "")
    if not (prev and _inside(folder, prev)):
        prev = next((n for n in ("preview.jpg", "preview.gif", "preview.png") if _inside(folder, n)), "")
    props = (j.get("general") or {}).get("properties") if isinstance(j.get("general"), dict) else None
    it = {"id": iid, "name": str(j.get("title") or iid)[:200], "type": kind, "file": rel, "prev": prev, "added": _added(folder), "src": src,
          "root": folder, "opts": len(props) if kind == "web" and isinstance(props, dict) else 0,
          "adult": str(j.get("contentrating") or "").lower() in ("questionable", "mature")}
    if kind == "scene":
        it["no"] = "scene"
    elif kind == "video":
        it["mb"] = round(os.path.getsize(_inside(folder, rel)) / 1048576, 1)
        if not rel.lower().endswith(PLAYS):
            it["no"] = "format"
    return it


def scan(workshops, folders):
    """Every wallpaper on this device as ({id: item}, problems). The first library that has an item wins."""
    out, bad = {}, 0
    for w in workshops:
        try:
            names = sorted(os.listdir(w))
        except OSError:
            continue
        for n in names:
            if n in out or not n.isdigit():
                continue
            j = _project(os.path.join(w, n))
            it = _make(n, os.path.join(w, n), j, "workshop") if j else None
            if it:
                out[n] = it
            else:
                bad += 1
    for f in folders:
        try:
            names = sorted(n for n in os.listdir(f) if not n.startswith("."))
        except OSError:
            continue
        for n in names:
            p = os.path.join(f, n)
            own = "own-" + hashlib.sha1(os.path.realpath(p).encode("utf-8", "surrogateescape")).hexdigest()[:16]
            if os.path.isdir(p):
                j = _project(p)
                if not j or str(j.get("type") or "").lower() != "video":
                    continue
                iid = n if n.isdigit() else own
                it = _make(iid, p, j, "folder")
                was = out.get(iid)
                if it and (not was or was["type"] == "scene"):
                    if was:  # a scene the user subscribes to, now with a converted video
                        it.update(name=was["name"], scene=True, src="workshop")
                    out[iid] = it
            elif n.lower().endswith(VIDEO) and _inside(f, n):
                out.setdefault(own, {"id": own, "name": os.path.splitext(n)[0][:200], "type": "video", "file": n, "prev": "", "added": _added(p), "src": "folder", "root": f,
                                     "opts": 0, "mb": round(os.path.getsize(p) / 1048576, 1), **({} if n.lower().endswith(PLAYS) else {"no": "format"})})
    return out, bad


def _data(name):
    return os.path.join(os.path.dirname(_file()), name)


def _load_json(name, kind):
    try:
        with open(_data(name), encoding="utf-8") as f:
            v = json.load(f)
        return v if isinstance(v, kind) else kind()
    except (OSError, ValueError):
        return kind()


def _save_json(name, v):
    p = _data(name)
    with open(p + ".tmp", "w", encoding="utf-8") as f:
        json.dump(v, f)
    os.replace(p + ".tmp", p)


def video_folders(home):
    """Folders with the user's own videos and converted scenes; the picker can add more."""
    base = [os.path.join(home, "Videos", "Decky.wall"), os.path.join(home, "Videos", "Decky.wall scenes")]
    out = []
    for f in base + [x for x in _load_json("folders.json", list) if isinstance(x, str)]:
        r = os.path.realpath(f)
        if r not in out and os.path.isdir(r):
            out.append(r)
    return out


def folder_change(path, add):
    if not isinstance(path, str) or not os.path.isabs(path):
        return {"ok": False, "error": "Not a folder path."}
    r = os.path.realpath(path)
    have = [x for x in _load_json("folders.json", list) if isinstance(x, str)]
    if add:
        if not os.path.isdir(r):
            return {"ok": False, "error": "That folder does not exist."}
        if len(have) >= 20:
            return {"ok": False, "error": "20 folders at most. Remove one first."}
        have = [x for x in have if x != r] + [r]
    else:
        have = [x for x in have if x != r]
    _save_json("folders.json", have)
    return {"ok": True}


def scan_now():
    global _items
    _items, bad = scan(we_sources(_home()), video_folders(_home()))
    plug = _plugin_dir()
    if os.path.isdir(os.path.join(plug, "dist")) and any(it["src"] == "workshop" and it["type"] == "video" and not it.get("scene") and not _near(it) and os.stat(it["root"]).st_dev == os.stat(plug).st_dev for it in _items.values()):
        mirror_once()  # subscribed a moment ago: link it now instead of at the next refresh
    return bad


def chooser_read():
    return _load_json("chooser.json", dict)


def chooser_write(text):
    """The library, shuffle and the page's switches. Kept apart from settings.json, which stays exactly as it was."""
    v = json.loads(text) if isinstance(text, str) and len(text) <= MAX_BYTES else None
    if not isinstance(v, dict):
        return False
    _save_json("chooser.json", v)
    return True


def _opt_stamp(iid, opts):
    return hashlib.sha1(json.dumps(opts.get(iid) or {}, sort_keys=True).encode()).hexdigest()[:8]


def _near(it):
    """True when Decky already serves this very file through dist/workshop (same drive, link up to date)."""
    if it["type"] != "video" or it["src"] != "workshop" or it.get("scene"):
        return False
    try:
        return os.path.samefile(os.path.join(_plugin_dir(), "dist", "workshop", WE_APP, it["id"], it["file"]), os.path.join(it["root"], it["file"]))
    except OSError:
        return False


def listing():
    """What the frontend may know about each wallpaper: never a path on disk."""
    opts = _load_json("web-options.json", dict)
    items = []
    for it in _items.values():
        o = {k: v for k, v in it.items() if k != "root"}
        o["near"] = _near(it)
        o["prev"] = bool(it["prev"])
        if it["type"] == "web":
            o["ov"] = _opt_stamp(it["id"], opts)
        items.append(o)
    extra = [x for x in _load_json("folders.json", list) if isinstance(x, str)]
    return {"items": items, "folders": [{"path": f, "added": f in extra} for f in video_folders(_home())]}


def _props(it):
    j = _project(it["root"]) or {}
    g = j.get("general") if isinstance(j.get("general"), dict) else {}
    p = g.get("properties") if isinstance(g.get("properties"), dict) else {}
    loc = g.get("localization") if isinstance(g.get("localization"), dict) else {}
    words = loc.get("en-us") if isinstance(loc.get("en-us"), dict) else {}
    return {k: v for k, v in p.items() if isinstance(v, dict)}, words


def _label(text, key, words):
    t = str(text or key)
    t = str(words.get(t, t))
    if t.startswith("ui_"):
        t = re.sub(r"^ui_(browse_properties_)?", "", t).replace("_", " ").capitalize()
    t = re.sub(r"<[^>]*>", "", t)
    return re.sub(r"\s+", " ", t).strip()[:120] or key


def web_options(iid):
    """The adjustable settings of a web wallpaper, with the user's own values."""
    it = _items.get(iid)
    if not it or it["type"] != "web":
        return {"options": []}
    props, words = _props(it)
    mine = _load_json("web-options.json", dict).get(iid) or {}
    out = []
    for k, v in sorted(props.items(), key=lambda kv: kv[1].get("order") if isinstance(kv[1].get("order"), (int, float)) else 0):
        t = {"color": "color", "bool": "bool", "boolean": "bool", "slider": "slider", "combo": "combo", "combolist": "combo", "textinput": "text"}.get(str(v.get("type") or "").lower())
        if not t:
            continue  # files, groups and captions ("text") have nothing to set here
        o = {"key": k, "text": _label(v.get("text"), k, words), "type": t, "value": mine.get(k, v.get("value")), "default": v.get("value")}
        if t == "slider":
            o.update(min=v.get("min", 0), max=v.get("max", 100), step=v.get("step") or (0.1 if v.get("fraction") else 1))
        if t == "combo":
            o["options"] = [{"label": _label(x.get("label"), str(x.get("value")), words), "value": x.get("value")} for x in v.get("options") or [] if isinstance(x, dict)]
        out.append(o)
    return {"options": out}


def web_options_save(iid, values):
    it = _items.get(iid)
    if not it or it["type"] != "web":
        return False
    allo = _load_json("web-options.json", dict)
    if values is None:
        allo.pop(iid, None)
    else:
        props, _ = _props(it)
        allo[iid] = {k: v for k, v in values.items() if k in props and isinstance(v, (str, int, float, bool)) and len(str(v)) < 4000}
    _save_json("web-options.json", allo)
    return True


def _js(v):
    return json.dumps(v).replace("<", "\\u003c")


def web_page(iid):
    """The wallpaper's page with the helper script (web-shim.js) added first, as the selector does when it bakes."""
    it = _items[iid]
    with open(_inside(it["root"], it["file"]), "rb") as f:
        html = f.read().decode("utf-8", "surrogateescape")
    with open(os.path.join(_plugin_dir(), "web-shim.js"), encoding="utf-8") as f:
        shim = f.read()
    props, _ = _props(it)
    mine = _load_json("web-options.json", dict).get(iid) or {}
    snap = {k: {"value": mine.get(k, v.get("value")), **({"text": v["text"]} if v.get("text") is not None else {})} for k, v in props.items()}
    cfg = {"fakeAudio": False, "fakeMouse": False, "padMouse": False, "debug": False, "bgm": False}
    tag = "<script>" + shim.replace("__SNAPSHOT__", _js(snap), 1).replace("__CFG__", _js(cfg), 1) + "</script>"
    m = re.search(r"<head(?:\s[^>]*)?>", html, re.I) or re.search(r"<!doctype[^>]*>", html, re.I)
    at = m.end() if m else 0
    return (html[:at] + tag + html[at:]).encode("utf-8", "surrogateescape")


def gif_still(b):
    """One frame of a GIF as a GIF of its own, so a page of previews doesn't animate; anything else unchanged.

    The first frame, unless it is nearly empty (many previews fade in from black: it packs to a fraction of the
    others). Then the first full frame with a real picture in it, drawn without needing the ones before it.
    """
    try:
        if b[:6] not in (b"GIF87a", b"GIF89a"):
            return b
        i = 13 + (3 * 2 ** ((b[10] & 7) + 1) if b[10] & 0x80 else 0)
        head, ext, clear, frames = b[:i], b"", False, []

        def blocks(k):
            while b[k]:
                k += b[k] + 1
            return k + 1
        while b[i] != 0x3B:
            if b[i] == 0x21:
                e = blocks(i + 2)
                if b[i + 1] == 0xF9:
                    ext, clear = b[i:e], bool(b[i + 3] & 1)
            elif b[i] == 0x2C:
                e = blocks(i + 10 + (3 * 2 ** ((b[i + 9] & 7) + 1) if b[i + 9] & 0x80 else 0) + 1)
                if e > len(b):
                    return b
                frames.append((e - i, b[i + 5:i + 9] == b[6:10], clear, ext, i, e))
                ext, clear = b"", False
            else:
                return b
            i = e
        most = max(f[0] for f in frames)
        best = frames[0]
        if best[0] < most * 0.35:
            rich = [f for f in frames if f[1] and f[0] >= most * 0.6]
            best = next((f for f in rich if not f[2]), rich[0] if rich else best)
        return head + best[3] + b[best[4]:best[5]] + b"\x3b"
    except (IndexError, ValueError):
        return b


def _route(kind, path):
    """(file path, None) or (None, bytes+type) for a request path, or None. Each port answers only for its own kind."""
    parts = unquote(path.split("?")[0].split("#")[0], errors="replace").split("/")
    if len(parts) < 5 or parts[:3] != ["", "plugins", KEY]:
        return None
    what, iid, rel = parts[3], parts[4], "/".join(parts[5:])
    if what == "wp":  # web wallpapers baked by the selector: dist/wp/<folder>/...
        if kind != "web" or not ID_OK.match(iid) or not rel:
            return None
        p = _find(os.path.join(_plugin_dir(), "dist", "wp", iid), rel)
        return (p, None) if p else None
    if not _items:
        scan_now()  # the backend just restarted and Steam is still asking for what it was playing
    it = _items.get(iid)
    if not it:
        return None
    if what == "t" and kind == "media" and it["prev"] and not rel:
        p = _inside(it["root"], it["prev"])
        if not p or os.path.getsize(p) > 32 * 1024 * 1024:
            return None
        if not p.lower().endswith(".gif"):
            return p, None
        with open(p, "rb") as f:
            return None, (gif_still(f.read()), "image/gif")
    if what != "i" or it["type"] != ("video" if kind == "media" else "web"):
        return None
    if rel == it["file"]:
        if kind == "web":
            return None, (web_page(iid), MIME[".html"])
        p = _inside(it["root"], rel)
        return (p, None) if p else None
    p = _find(it["root"], rel) if kind == "web" else None
    return (p, None) if p else None


async def _reply(w, status, headers, body=b""):
    text = {200: "OK", 206: "Partial Content", 304: "Not Modified", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 416: "Range Not Satisfiable"}[status]
    head = "HTTP/1.1 %d %s\r\n" % (status, text) + "".join("%s: %s\r\n" % kv for kv in headers) + "\r\n"
    w.write(head.encode("latin-1") + body)
    await w.drain()


async def _answer(kind, port, w, method, path, h):
    loop = asyncio.get_running_loop()
    base = [("Cache-Control", "no-cache"), ("X-Content-Type-Options", "nosniff")]
    if h.get("host") not in ("localhost:%d" % port, "127.0.0.1:%d" % port):  # a web site that points its own name here
        return await _reply(w, 403, base + [("Content-Length", "0")])
    if method not in ("GET", "HEAD"):
        return await _reply(w, 405, base + [("Content-Length", "0")])
    try:
        r = await loop.run_in_executor(None, _route, kind, path)
    except (OSError, ValueError, KeyError, TypeError):
        r = None
    if not r:
        return await _reply(w, 404, base + [("Content-Length", "0")])
    p, made = r
    if made:
        return await _reply(w, 200, base + [("Content-Type", made[1]), ("Content-Length", str(len(made[0])))], b"" if method == "HEAD" else made[0])
    f = await loop.run_in_executor(None, open, p, "rb")
    try:
        st = os.fstat(f.fileno())
        n = st.st_size
        tag = '"%x-%x"' % (n, st.st_mtime_ns)
        base += [("Content-Type", MIME.get(os.path.splitext(p)[1].lower(), "application/octet-stream")), ("Accept-Ranges", "bytes"), ("ETag", tag)]
        if h.get("if-none-match") == tag:
            return await _reply(w, 304, base)
        a, e, status = 0, n, 200
        m = re.match(r"^bytes=(\d*)-(\d*)$", h.get("range", ""))
        if m and (m.group(1) or m.group(2)) and h.get("if-range", tag) == tag:
            if m.group(1):
                a, e = int(m.group(1)), min(int(m.group(2)) + 1, n) if m.group(2) else n
            else:
                a = max(0, n - int(m.group(2)))
            if a >= n or a >= e:
                return await _reply(w, 416, base + [("Content-Range", "bytes */%d" % n), ("Content-Length", "0")])
            status = 206
            base.append(("Content-Range", "bytes %d-%d/%d" % (a, e - 1, n)))
        await _reply(w, status, base + [("Content-Length", str(e - a))])
        if method == "GET":
            f.seek(a)
            while a < e:
                b = await loop.run_in_executor(None, f.read, min(CHUNK, e - a))
                if not b:
                    raise ConnectionError("file got shorter")
                a += len(b)
                w.write(b)
                await w.drain()
    finally:
        f.close()


def _client(kind):
    async def go(r, w):
        if len(_conns) >= 96:
            w.close()
            return
        _conns.add(w)
        try:
            port = w.get_extra_info("sockname")[1]
            while True:
                head = await asyncio.wait_for(r.readuntil(b"\r\n\r\n"), 60)
                lines = head.decode("latin-1").split("\r\n")
                req = lines[0].split(" ")
                if len(req) != 3:
                    break
                h = {k.strip().lower(): v.strip() for k, _, v in (x.partition(":") for x in lines[1:] if x)}
                await _answer(kind, port, w, req[0], req[1], h)
                if h.get("connection", "").lower() == "close" or req[0] not in ("GET", "HEAD"):
                    break
        except (asyncio.IncompleteReadError, asyncio.LimitOverrunError, asyncio.TimeoutError, OSError):
            pass
        finally:
            _conns.discard(w)
            w.close()
    return go


async def servers_start():
    async with _starting:  # the start-up and the first question can come at the same time
        for kind in ("media", "web"):
            if kind in _servers:
                continue
            for port in (PORTS[kind], 0):
                try:
                    _servers[kind] = await asyncio.start_server(_client(kind), "127.0.0.1", port, limit=32 * 1024)
                    break
                except OSError:
                    continue
    return ports()


def ports():
    return {k: (_servers[k].sockets[0].getsockname()[1] if k in _servers and _servers[k].sockets else 0) for k in ("media", "web")}


async def servers_stop():
    for s in list(_servers.values()):
        s.close()
    _servers.clear()
    for w in list(_conns):
        w.close()

async def servers_quietly():
    try:
        await servers_start()
    except Exception:
        pass  # the list says so (ports 0); everything else keeps working


def _file():
    base = os.environ.get("DECKY_PLUGIN_RUNTIME_DIR") or os.path.expanduser("~/homebrew/data/Live Wallpaper")
    os.makedirs(base, exist_ok=True)  # raise if impossible: never silently fall back elsewhere
    return os.path.join(base, "settings.json")

def _read():
    p = _file()
    if not os.path.exists(p):
        return "{}"          # first run: nothing saved yet (safe to start saving)
    with open(p) as f:       # any OTHER failure raises -> the frontend retries and keeps
        text = f.read()      # saving blocked, so a bad read can never wipe the file
    return text if text.strip() else "{}"

def _write(text):
    p = _file(); tmp = p + ".tmp"
    with open(tmp, "w") as f:
        f.write(text)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, p)
    return True

def _log_write(p, text):
    with open(p, "w", encoding="utf-8") as f:
        f.write(text)
    try:
        os.chmod(p, 0o666)
    except Exception:
        pass
    return p

class Plugin:
    async def _main(self):
        global _mirror_task
        _mirror_task = asyncio.get_running_loop().create_task(_mirror_loop())
        await servers_quietly()

    async def wallpapers(self, *args):
        """Everything the Game Mode picker can offer, read fresh from disk, and the two ports it plays from."""
        try:
            loop = asyncio.get_running_loop()
            await servers_start()
            bad = await loop.run_in_executor(None, scan_now)
            return {"ok": True, "key": KEY, **ports(), **(await loop.run_in_executor(None, listing)), "saved": chooser_read(), "skipped": bad}
        except Exception as e:
            return {"ok": False, "error": str(e)[:300]}

    async def wallpaper_options(self, iid=None, *args):
        return await asyncio.get_running_loop().run_in_executor(None, web_options, str(iid))

    async def wallpaper_options_save(self, iid=None, values=None, *args):
        try:
            return await asyncio.get_running_loop().run_in_executor(None, web_options_save, str(iid), values if isinstance(values, dict) else None)
        except Exception:
            return False

    async def wallpaper_folder(self, path=None, add=True, *args):
        try:
            return await asyncio.get_running_loop().run_in_executor(None, folder_change, path, bool(add))
        except Exception as e:
            return {"ok": False, "error": str(e)[:300]}

    async def chooser_save(self, data=None, *args):
        try:
            return await asyncio.get_running_loop().run_in_executor(None, chooser_write, data)
        except Exception:
            return False

    async def settings_load(self, *args):
        return _read()

    async def settings_save(self, data=None, *args):
        try:
            text = data if isinstance(data, str) else json.dumps(data)
            if len(text) > MAX_BYTES:
                return False
            obj = json.loads(text)    # validate before writing
            if not isinstance(obj, dict):
                return False
            return _write(text)
        except Exception:
            return False

    async def log_save(self, data=None, *args):
        # Debug log from Quick Access -> "Export debug log". Written next to settings.json and,
        # if it exists, to the user's Desktop. Returns the path the user should open.
        try:
            text = data if isinstance(data, str) else json.dumps(data)
            text = text[:2 * 1024 * 1024]
            out = _log_write(os.path.join(os.path.dirname(_file()), "decky-wall-log.txt"), text)
            home = os.environ.get("DECKY_USER_HOME") or os.path.expanduser("~")
            desk = os.path.join(home, "Desktop")
            if os.path.isdir(desk):
                try:
                    out = _log_write(os.path.join(desk, "decky-wall-log.txt"), text)
                except Exception:
                    pass
            return out
        except Exception:
            return False

    async def _unload(self):
        global _mirror_task
        if _mirror_task:
            _mirror_task.cancel()
            _mirror_task = None
        await servers_stop()
