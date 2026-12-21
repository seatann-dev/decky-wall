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
