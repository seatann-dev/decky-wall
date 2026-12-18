import os, json

# Live Wallpaper backend: persists the QAM settings / per-game / Home default blob.
# Note (Decky on this device): inside Plugin methods `self` is the CLASS, so all helpers
# are module-level functions; never call self.helper().

MAX_BYTES = 1024 * 1024  # a settings blob is a few KB; refuse anything absurd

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
        pass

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
        pass
