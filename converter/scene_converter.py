#!/usr/bin/env python3
"""Decky.wall Scene Converter (experimental): turns the Wallpaper Engine scenes you subscribe to into looping videos.

It runs your own Wallpaper Engine (a private copy of it) under Valve's Proton on a hidden screen, records 20 seconds of
each scene, and writes ~/Videos/Decky.wall scenes/<Workshop ID>/. The Live Wallpaper plugin plays them from there.
It never writes into Wallpaper Engine, the Workshop or any Steam folder, and downloads nothing.

  scene_converter.py                convert every scene that has no video yet
  scene_converter.py --list         only say what there is to do
  scene_converter.py ID [ID...]     only these scenes
  --out DIR                         write somewhere else     --pause   wait for Enter at the end
"""
import ctypes, json, os, re, shutil, signal, subprocess, sys, time
import we_tex

HOME = os.path.expanduser("~")
BASE = os.environ.get("DWC_BASE") or os.path.join(HOME, ".local", "share", "decky-wall-converter")
OUT = os.path.join(HOME, "Videos", "Decky.wall scenes")
APP, W, H, SECONDS, FADE, TITLE = "431960", 1920, 1080, 20, 2, "DWCSCENE"
NAME = "Decky.wall Scene Converter (experimental)"


class Problem(Exception):
    """Something the user should read."""


# ---- what is on this device ------------------------------------------------------------------------------------
def libraries(home=HOME):
    out = []
    for r in (".local/share/Steam", ".steam/steam", ".var/app/com.valvesoftware.Steam/.local/share/Steam"):
        r = os.path.join(home, r); found = [r]
        try:
            with open(os.path.join(r, "steamapps", "libraryfolders.vdf"), encoding="utf-8", errors="replace") as f:
                found += [p.replace("\\\\", "\\") for p in re.findall(r'"path"\s+"([^"]+)"', f.read())]
        except OSError:
            pass
        for p in found:
            p = os.path.realpath(p)
            if p not in out and os.path.isdir(os.path.join(p, "steamapps")):
                out.append(p)
    return out


def find_we(libs):
    return next((p for p in (os.path.join(l, "steamapps", "common", "wallpaper_engine") for l in libs) if os.path.isfile(os.path.join(p, "wallpaper64.exe"))), None)


def find_proton(libs):
    """Valve's Proton: the newest numbered one from 10 up, else Experimental."""
    if os.environ.get("DWC_PROTON"):
        return os.environ["DWC_PROTON"]
    have = {}
    for l in libs:
        c = os.path.join(l, "steamapps", "common")
        for n in os.listdir(c) if os.path.isdir(c) else []:
            if n.startswith("Proton") and os.path.isfile(os.path.join(c, n, "proton")):
                have.setdefault(n, os.path.join(c, n))
    num = lambda n: (lambda m: (int(m[1]), int(m[2])) if m else (0, 0))(re.match(r"^Proton (\d+)\.(\d+)", n))
    best = sorted((n for n in have if num(n)[0] >= 10), key=num, reverse=True) + [n for n in ("Proton - Experimental", "Proton Hotfix") if n in have]
    return have[best[0]] if best else None


def scenes(libs):
    out = {}
    for l in libs:
        d = os.path.join(l, "steamapps", "workshop", "content", APP)
        for n in sorted(os.listdir(d)) if os.path.isdir(d) else []:
            try:
                with open(os.path.join(d, n, "project.json"), encoding="utf-8-sig", errors="replace") as f:
                    j = json.load(f)
                if n.isdigit() and n not in out and str(j.get("type") or "").lower() == "scene":
                    out[n] = {"id": n, "title": str(j.get("title") or n), "dir": os.path.join(d, n), "project": j}
            except (OSError, ValueError, AttributeError):
                continue
    return list(out.values())


def todo(all_scenes, out):
    return [s for s in all_scenes if not os.path.exists(os.path.join(out, s["id"]))]


LIVE = re.compile(r"clock|\bdate\b|calendar|media|music|player|visuali[sz]|spectrum|audio|weather|countdown|cpu|\btime\b|mouse|cursor|"
                  r"时间|时钟|日期|音乐|播放|频谱|音频|倒计时|天气|歌词|lyric|鼠标", re.I)
# a few public scenes whose switches have names nobody could guess, checked by eye
KNOWN = {"2134765860": {"day_night_settings": 3}, "3521337568": {"newproperty3": False}, "3113287126": {"day": False}, "3819548334": {"switch": False, "switch1": False},
         "3509243656": {"day": False}, "3804689861": {"newproperty1": False, "newproperty3": False},
         "3299228616": {k: 0 for k in ("clockopacity", "clockopacity1", "clockopacity2", "clockopacity3", "clockopacity4", "musicbar", "musicbar1", "musicbar2", "musicbar3", "musicbar4", "opbar", "opclock")}}


def quiet(scene):
    """Settings that hide clocks, music bars and the like: a looping video can't show live data."""
    props = (scene["project"].get("general") or {}).get("properties") or {}
    out = {}
    for k, p in props.items():
        if isinstance(p, dict) and p.get("type") == "bool" and p.get("value") and (LIVE.search(k) or LIVE.search(re.sub(r"<[^>]+>", "", str(p.get("text", ""))))):
            out[k] = False
    out.update(KNOWN.get(scene["id"], {}))
    return out


def missing(tools, encoders, we, proton, steam):
    out = ["%s: %s" % (t, why) for t, why in (("gamescope", "draws the hidden screen"), ("Xwayland", "runs Wallpaper Engine's window"), ("ffmpeg", "records the video"), ("ffprobe", "reads video files (part of ffmpeg)")) if not tools.get(t)]
    if tools.get("ffmpeg"):
        out += ["ffmpeg with the %s encoder: %s" % (e, why) for e, why in (("libx264", "makes the MP4"), ("hap", "prepares video layers")) if not re.search(r"\b%s\b" % e, encoders)]
    if not we:
        out.append("Wallpaper Engine: install it in Steam (it's yours to run; the converter uses a copy)")
    if not proton:
        out.append("Proton 10 or newer: in Steam, install \u201cProton 11.0\u201d (Library, Tools)")
    if not steam:
        out.append("Steam: start it first and sign in (Wallpaper Engine asks it for your licence)")
    return out


# ---- the private copy of Wallpaper Engine ------------------------------------------------------------------------
def _stamp(we):
    out = []
    for n in ("version.json", "wallpaper64.exe"):
        try:
            st = os.stat(os.path.join(we, n)); out.append([n, st.st_size, int(st.st_mtime)])
        except OSError:
            out.append([n, 0, 0])
    return out


def private_copy(we, dest):
    """Copy the install (free on btrfs), again only after an update. Never links: Wallpaper Engine writes into its folder."""
    mark = os.path.join(dest, ".copied-from.json"); now = _stamp(we)
    try:
        with open(mark) as f:
            if json.load(f) == now:
                return False
    except (OSError, ValueError):
        pass
    tmp = dest + ".new"
    shutil.rmtree(tmp, ignore_errors=True); os.makedirs(os.path.dirname(dest), exist_ok=True)
    subprocess.run(["cp", "-r", "--preserve=timestamps", "--reflink=auto", we, tmp], check=True)
    for n in os.listdir(tmp):
        if n.endswith(".mdmp") or n == "log.txt":
            os.unlink(os.path.join(tmp, n))
    cfg = os.path.join(tmp, "config.json")
    try:
        with open(cfg, encoding="utf-8-sig") as f:
            c = json.load(f)
    except (OSError, ValueError):
        c = {}

    def set_in(d):
        if isinstance(d, dict):
            if "safemode" in d:  # its Safe Start window would cover the scene
                d["safemode"] = False
            for k, v in (("fps", 30), ("msaa", "x4"), ("preset", "high")):
                if k in d and isinstance(d[k], type(v)):
                    d[k] = v
            for v in d.values():
                set_in(v)
    set_in(c)
    if c:
        with open(cfg, "w", encoding="utf-8") as f:
            json.dump(c, f, indent=1)
    with open(os.path.join(tmp, ".copied-from.json"), "w") as f:
        json.dump(now, f)
    if os.path.isdir(dest):
        shutil.rmtree(dest)
    os.rename(tmp, dest)
    return True


# ---- X11, without xdotool ----------------------------------------------------------------------------------------
class Screen:
    """The hidden screen's windows, through libX11."""
    def __init__(self, name):
        x = self.x = ctypes.CDLL("libX11.so.6"); P, U, I = ctypes.c_void_p, ctypes.c_ulong, ctypes.c_int
        x.XOpenDisplay.restype = P; x.XOpenDisplay.argtypes = [ctypes.c_char_p]; x.XDefaultRootWindow.restype = U; x.XDefaultRootWindow.argtypes = [P]
        x.XQueryTree.argtypes = [P, U, ctypes.POINTER(U), ctypes.POINTER(U), ctypes.POINTER(ctypes.POINTER(U)), ctypes.POINTER(ctypes.c_uint)]
        x.XFetchName.argtypes = [P, U, ctypes.POINTER(P)]; x.XFree.argtypes = [P]; x.XMoveResizeWindow.argtypes = [P, U, I, I, ctypes.c_uint, ctypes.c_uint]
        x.XWarpPointer.argtypes = [P, U, U, I, I, ctypes.c_uint, ctypes.c_uint, I, I]; x.XRaiseWindow.argtypes = [P, U]; x.XSync.argtypes = [P, I]; x.XCloseDisplay.argtypes = [P]
        self.quiet = ctypes.CFUNCTYPE(I, P, P)(lambda d, e: 0); x.XSetErrorHandler(self.quiet)  # a window can vanish while we look at it
        self.d = x.XOpenDisplay(name.encode())
        if not self.d:
            raise OSError("no screen " + name)

    def find(self, title, win=None, depth=0):
        x, U = self.x, ctypes.c_ulong; win = win or x.XDefaultRootWindow(self.d); r, p, kids, n = U(), U(), ctypes.POINTER(U)(), ctypes.c_uint(); out = []
        if depth and self.name(win) == title:
            out.append(win)
        if depth < 6 and x.XQueryTree(self.d, win, ctypes.byref(r), ctypes.byref(p), ctypes.byref(kids), ctypes.byref(n)):
            ids = [kids[i] for i in range(n.value)]
            if n.value:
                x.XFree(kids)
            for k in ids:
                out += self.find(title, k, depth + 1)
        return out

    def name(self, win):
        p = ctypes.c_void_p()
        if not self.x.XFetchName(self.d, win, ctypes.byref(p)) or not p.value:
            return ""
        s = ctypes.string_at(p.value).decode("utf-8", "replace"); self.x.XFree(p); return s

    def fill(self, title):
        for w in self.find(title):
            self.x.XMoveResizeWindow(self.d, w, 0, 0, W, H); self.x.XRaiseWindow(self.d, w)
        self.x.XWarpPointer(self.d, 0, self.x.XDefaultRootWindow(self.d), 0, 0, 0, 0, W // 2, H // 2)  # scenes that follow the mouse look straight ahead
        self.x.XSync(self.d, 0)


# ---- running things ------------------------------------------------------------------------------------------------
def procs(*need):
    """Process IDs whose command line starts on Wine's Z: drive in our private copy and has all these words."""
    mine = ("Z:" + os.path.join(BASE, "we", "wallpaper64.exe").replace("/", "\\")).lower().encode()
    out = []
    for p in os.listdir("/proc"):
        if p.isdigit():
            try:
                with open("/proc/%s/cmdline" % p, "rb") as f:
                    c = f.read()
            except OSError:
                continue
            if c.lower().startswith(mine) and all(n.encode() in c for n in need):
                out.append(int(p))
    return out


def steam_running():
    for p in os.listdir("/proc"):
        if p.isdigit():
            try:
                with open("/proc/%s/comm" % p) as f:
                    if f.read().strip() == "steam":
                        return True
            except OSError:
                pass
    return False


class Lab:
    """The hidden screen and Wallpaper Engine on it."""
    def __init__(self, proton, log):
        self.proton, self.log, self.gs, self.we, self.scr = proton, log, None, None, None
        self.pfx = os.path.join(BASE, "pfx"); self.num = next(n for n in range(97, 160) if not os.path.exists("/tmp/.X11-unix/X%d" % n) and not os.path.exists("/tmp/.X%d-lock" % n))
        self.disp = ":%d" % self.num
        self.env = {**os.environ, "STEAM_COMPAT_DATA_PATH": self.pfx, "STEAM_COMPAT_CLIENT_INSTALL_PATH": libraries()[0], "SteamAppId": APP, "SteamGameId": APP, "DISPLAY": self.disp, "XDG_SESSION_TYPE": "x11",
                    "PULSE_SERVER": "unix:/nonexistent/decky-wall", "PIPEWIRE_REMOTE": "/nonexistent/decky-wall", "PROTON_LOG": "0", "WINEDEBUG": "-all"}  # no sound server in reach: nothing can be heard
        self.env.pop("WAYLAND_DISPLAY", None)

    def spawn(self, cmd, **k):
        return subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=self.log, stderr=self.log, start_new_session=True, **k)

    def screen(self):
        self.gs = self.spawn(["gamescope", "--backend", "headless", "-W", str(W), "-H", str(H), "-w", str(W), "-h", str(H), "--expose-wayland", "--",
                              "Xwayland", self.disp, "-geometry", "%dx%d" % (W, H), "-fullscreen", "-noreset"])
        for _ in range(60):
            time.sleep(0.5)
            if self.gs.poll() is not None:
                break
            if os.path.exists("/tmp/.X11-unix/X%d" % self.num):
                try:
                    self.scr = Screen(self.disp); return
                except OSError:
                    pass
        raise Problem("The hidden screen did not start.")

    def run(self, args, limit):
        p = self.spawn([sys.executable, os.path.join(self.proton, "proton"), "run"] + args, env=self.env, cwd=os.path.join(BASE, "we"))
        try:
            p.wait(limit)
        except subprocess.TimeoutExpired:
            self.kill(p)

    def kill(self, p):
        for sig in (signal.SIGTERM, signal.SIGKILL):
            try:
                os.killpg(p.pid, sig); p.wait(5); return
            except (ProcessLookupError, PermissionError):
                return
            except subprocess.TimeoutExpired:
                continue

    def prepare(self):
        os.makedirs(self.pfx, exist_ok=True)
        if not os.path.exists(os.path.join(self.pfx, "pfx", "system.reg")):
            self.run(["cmd", "/c", "exit"], 300)

    def stop_we(self):
        subprocess.run([os.path.join(self.proton, "files", "bin", "wineserver"), "-k"], env={**self.env, "WINEPREFIX": os.path.join(self.pfx, "pfx")}, stdout=self.log, stderr=self.log, timeout=30)
        if self.we:
            self.kill(self.we); self.we = None
        time.sleep(2)

    def start_we(self):
        """A new Wallpaper Engine for every scene: changing scenes inside one often freezes it."""
        for _ in range(2):
            self.stop_we()
            self.we = self.spawn([sys.executable, os.path.join(self.proton, "proton"), "run", os.path.join(BASE, "we", "wallpaper64.exe"), "-nobrowse"], env=self.env, cwd=os.path.join(BASE, "we"))
            for _ in range(45):
                time.sleep(2)
                if procs("-nobrowse"):
                    time.sleep(12); return
        raise Problem("Wallpaper Engine did not start")

    def control(self, text, limit=15):
        bat = os.path.join(BASE, "work", "control.bat")  # through a .bat: Wine's own argument quoting breaks the settings
        with open(bat, "w", encoding="utf-8", newline="") as f:
            f.write('@echo off\r\n"%s" -control %s\r\n' % (win(os.path.join(BASE, "we", "wallpaper64.exe")), text))
        self.run([bat], limit)

    def alive(self):
        return bool(procs("-nobrowse") and self.scr.find(TITLE))

    def record(self, scene, folder, clip):
        self.start_we()
        self.control('openWallpaper -file "%s" -playInWindow "%s" -width %d -height %d -borderless' % (win(os.path.join(folder, "project.json")), TITLE, W, H))
        for _ in range(20):
            if self.scr.find(TITLE):
                break
            time.sleep(1)
        else:
            raise Problem("Wallpaper Engine crashed" if not procs("-nobrowse") else "Wallpaper Engine did not open it")
        q = quiet(scene); send = "applyProperties -properties RAW~(%s)~END" % json.dumps(q, separators=(",", ":"))
        if q:
            self.control(send)
        self.scr.fill(TITLE)
        if q:
            time.sleep(7); self.control(send)  # the first one is lost when the scene is still loading
        for p in procs("-control"):
            try:
                os.kill(p, signal.SIGKILL)  # a stuck helper would leave an error box over the scene
            except OSError:
                pass
        time.sleep(12)
        if not self.alive():
            raise Problem("Wallpaper Engine crashed")
        self.scr.fill(TITLE)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-nostdin", "-y", "-f", "x11grab", "-draw_mouse", "0", "-video_size", "%dx%d" % (W, H), "-framerate", "30", "-i", self.disp, "-t", str(SECONDS),
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", clip], check=True, stdout=self.log, stderr=self.log, timeout=SECONDS * 4)
        if not self.alive():
            raise Problem("Wallpaper Engine crashed")

    def close(self):
        try:
            self.stop_we()
        except Exception:
            pass
        if self.gs:
            self.kill(self.gs)


def win(p):
    return "Z:" + p.replace("/", "\\")


def is_flat(video):
    """True when every sampled moment is one flat colour: black, or a screen where nothing was drawn."""
    b = subprocess.run(["ffmpeg", "-loglevel", "error", "-nostdin", "-i", video, "-vf", "fps=1,scale=320:180", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    f = [b[i:i + 57600] for i in range(0, len(b) - 57599, 57600)]
    return not f or all(max(x) - min(x) < 24 for x in f)


def make_loop(clip, out, fade=FADE):
    """The last seconds fade into the first ones, so the repeat has no jump."""
    n = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clip], capture_output=True, text=True, check=True).stdout)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-nostdin", "-y", "-i", clip, "-filter_complex",
                    "[0:v]trim=start={f},setpts=PTS-STARTPTS,fps=30,format=yuv420p[a];[0:v]trim=end={f},setpts=PTS-STARTPTS,fps=30,format=yuv420p[b];[a][b]xfade=transition=fade:duration={f}:offset={o}[v]".format(f=fade, o=round(n - 2 * fade, 3)),
                    "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], check=True, capture_output=True)


def write_output(scene, video, out):
    """<out>/<id>/ appears only when it is complete, and an existing one is never touched."""
    end, tmp = os.path.join(out, scene["id"]), os.path.join(out, "." + scene["id"] + ".partial")
    if os.path.exists(end):
        raise FileExistsError(end)
    shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    j, name = scene["project"], scene["id"] + "-scene.mp4"
    shutil.copyfile(video, os.path.join(tmp, name)); prev = ""
    for n in (str(j.get("preview") or ""), "preview.gif", "preview.jpg", "preview.png"):
        if n and os.path.basename(n) == n and os.path.isfile(os.path.join(scene["dir"], n)):
            shutil.copyfile(os.path.join(scene["dir"], n), os.path.join(tmp, n)); prev = n; break
    with open(os.path.join(tmp, "project.json"), "w", encoding="utf-8") as f:
        json.dump({"type": "video", "file": name, "title": scene["title"] + " (scene)", "preview": prev, "contentrating": j.get("contentrating", "Everyone"),
                   "description": "Converted from Wallpaper Engine scene %s by the Decky.wall Scene Converter (experimental)." % scene["id"], "source": {"workshopid": scene["id"], "type": "scene"}}, f, ensure_ascii=False, indent=1)
    os.rename(tmp, end)
    return os.path.getsize(os.path.join(end, name))


def convert_all(jobs, lab, out, log, say=print):
    done, failed = [], []
    for i, s in enumerate(jobs, 1):
        name = "[%d/%d] %s (%s)" % (i, len(jobs), s["title"][:44], s["id"]); say(name + " \u2026", end="", flush=True); t = time.time()
        work = os.path.join(BASE, "work", s["id"]); shutil.rmtree(work, ignore_errors=True); os.makedirs(work); why = ""
        try:
            log.write("\n==== %s %s\n" % (s["id"], s["title"])); log.flush()
            folder = s["dir"]
            try:
                layers = we_tex.video_layers(os.path.join(s["dir"], "scene.pkg")) if os.path.isfile(os.path.join(s["dir"], "scene.pkg")) else []
            except Exception as e:
                layers = []; log.write("package not read: %r\n" % e)
            if layers:
                folder = os.path.join(work, "scene"); we_tex.convert(s["dir"], folder); log.write("video layers: %s\n" % ", ".join(layers))
            clip, loop = os.path.join(work, "clip.mp4"), os.path.join(work, "loop.mp4")
            lab.record(s, folder, clip)
            if is_flat(clip):
                raise Problem("the recording stayed empty")
            make_loop(clip, loop); mb = write_output(s, loop, out) / 1048576
            done.append(s); say("\r%s  converted, %.0f MB, %d s" % (name, mb, time.time() - t))
        except (Problem, we_tex.Unusable) as e:
            why = str(e)
        except (OSError, ValueError, subprocess.SubprocessError) as e:
            why = "something went wrong (see the log)"; log.write("%r\n" % e)
        finally:
            shutil.rmtree(work, ignore_errors=True)
        if why:
            failed.append((s, why)); say("\r%s  failed: %s" % (name, why))
        log.write("result: %s\n" % (why or "ok")); log.flush()
    return done, failed


def main(argv):
    if "-h" in argv or "--help" in argv:
        print(__doc__); return 0
    out = argv[argv.index("--out") + 1] if "--out" in argv else OUT
    ids = [a for a in argv if a.isdigit() and a != out]
    print(NAME)
    if os.environ.get("XDG_CURRENT_DESKTOP") == "gamescope":
        print("Please run this in Desktop Mode."); return 2
    libs = libraries(); we, proton = find_we(libs), find_proton(libs)
    tools = {t: shutil.which(t) for t in ("gamescope", "Xwayland", "ffmpeg", "ffprobe")}
    enc = subprocess.run(["ffmpeg", "-hide_banner", "-encoders"], capture_output=True, text=True).stdout if tools["ffmpeg"] else ""
    everything = scenes(libs); jobs = [s for s in todo(everything, out) if not ids or s["id"] in ids]
    n = len(everything) - len(todo(everything, out))
    print("%d scenes: %d already converted, %d to do%s." % (len(everything), n, len(jobs), " (about %d minutes)" % (len(jobs) * 2) if jobs else ""))
    lack = missing(tools, enc, we, proton, steam_running())
    if "--list" in argv or not jobs or lack:
        for s in jobs if "--list" in argv else []:
            print("  %s  %s" % (s["id"], s["title"]))
        if lack and jobs:
            print("Missing:\n  " + "\n  ".join(lack))
        return 2 if lack and jobs else 0
    print("Using %s. Keep this window open. Steam shows Wallpaper Engine as running meanwhile." % os.path.basename(proton))
    os.makedirs(os.path.join(BASE, "log"), exist_ok=True); os.makedirs(os.path.join(BASE, "work"), exist_ok=True); os.makedirs(out, exist_ok=True)
    if shutil.disk_usage(BASE).free < 6 * 1024 ** 3:
        print("Less than 6 GB free in your home folder. Please make some room first."); return 2
    lock = os.path.join(BASE, "running.pid")
    try:
        with open(lock) as f:
            other = int(f.read())
        with open("/proc/%d/cmdline" % other) as f:
            if "scene_converter" in f.read():
                print("It is already running in another window."); return 2
    except (OSError, ValueError):
        pass
    with open(lock, "w") as f:
        f.write(str(os.getpid()))
    for s in (signal.SIGTERM, signal.SIGHUP):
        signal.signal(s, lambda *a: (_ for _ in ()).throw(KeyboardInterrupt()))
    done, failed, stopped = [], [], False
    with open(os.path.join(BASE, "log", time.strftime("%Y-%m-%d_%H%M%S") + ".txt"), "w", encoding="utf-8") as log:
        lab = None
        try:
            if private_copy(we, os.path.join(BASE, "we")):
                print("Made a private copy of Wallpaper Engine (yours stays as it is).")
            lab = Lab(proton, log); lab.screen(); lab.prepare()
            done, failed = convert_all(jobs, lab, out, log)
        except KeyboardInterrupt:
            stopped = True; print("\nStopped. Finished scenes are kept.")
        except (Problem, OSError, subprocess.SubprocessError) as e:
            log.write("%r\n" % e); print("\n%s\nThe log is %s" % (e if isinstance(e, Problem) else "Something went wrong.", log.name)); return 1
        finally:
            for s in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
                signal.signal(s, signal.SIG_IGN)
            if lab:
                lab.close()
            os.unlink(lock)
        if not stopped:
            print("Done: %d converted, %d failed, %d already done." % (len(done), len(failed), n))
        if failed:
            print("Failed scenes are tried again next time. The log is " + log.name)
    print("Videos are in %s\nNext: in Game Mode, Live Wallpaper \u2192 Choose wallpaper \u2192 Scenes." % out)
    return 0


if __name__ == "__main__":
    try:
        code = main(sys.argv[1:])
    except KeyboardInterrupt:
        code = 1
    if "--pause" in sys.argv:
        try:
            input("Press Enter to close.")
        except (EOFError, KeyboardInterrupt):
            pass
    sys.exit(code)
