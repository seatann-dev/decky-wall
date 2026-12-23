# Decky.wall release build. Usage: python3 build.py VERSION OUTDIR
# Sources (edit these, never the built files):
#   src/engine.js              = the plugin's dist/index.js (unbaked: keeps __LW_HEAD__ / __LW_MEDIA__)
#   src/selector-full.html     -> video-wallpaper-selector.html + live-wallpaper-selector.html (byte-identical)
#   src/selector-showcase.html -> index.html + docs/index.html (byte-identical)
#   src/plugin/                = main.py, web-shim.js, plugin.json, package.json, LICENSE
#   web-shim.js is the one source of the web wallpaper helper: it ships in the zip (the backend adds it while serving)
#   and is embedded in both selectors (WFS_SHIM_B64).
# Every selector gets TPL_B64 = base64(engine) and LWV = VERSION. The engine must already say "engine vVERSION".
import base64, hashlib, json, os, re, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ver, out = sys.argv[1], os.path.abspath(sys.argv[2])
src = lambda *p: os.path.join(HERE, "src", *p)
eng = open(src("engine.js"), encoding="utf-8").read()
assert "__LW_HEAD__" in eng and "__LW_MEDIA__" in eng, "engine must be unbaked"
assert "engine v" + ver in eng, "set the log header version in src/engine.js to v" + ver
assert 'LW_VERSION = "%s"' % ver in eng, "set LW_VERSION in src/engine.js to " + ver
b64 = base64.b64encode(eng.encode("utf-8")).decode()
shim64 = base64.b64encode(open(src("plugin", "web-shim.js"), "rb").read()).decode()

def selector(name):
    h = open(src(name), encoding="utf-8").read()
    h, n = re.subn(r'const TPL_B64="[^"]+"', lambda m: 'const TPL_B64="' + b64 + '"', h); assert n == 1, (name, "TPL_B64", n)
    h, n = re.subn(r'WFS_SHIM_B64="[^"]+"', lambda m: 'WFS_SHIM_B64="' + shim64 + '"', h); assert n == 1, (name, "WFS_SHIM_B64", n)
    h, n = re.subn(r"LWV='[0-9][^']*'", "LWV='" + ver + "'", h); assert n == 1, (name, "LWV", n)
    return h

os.makedirs(os.path.join(out, "docs"), exist_ok=True)
files = {"video-wallpaper-selector.html": selector("selector-full.html"), "index.html": selector("selector-showcase.html")}
files["live-wallpaper-selector.html"] = files["video-wallpaper-selector.html"]
files["docs/index.html"] = files["index.html"]
for n, h in files.items():
    open(os.path.join(out, n), "w", encoding="utf-8").write(h)

pkg = json.load(open(src("plugin", "package.json"))); pkg["version"] = ver
zp = os.path.join(out, "Live-Wallpaper-v%s.zip" % ver)
with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
    def add(arc, data):
        zi = zipfile.ZipInfo("Live Wallpaper/" + arc, (2026, 1, 1, 0, 0, 0)); zi.external_attr = 0o644 << 16; zi.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(zi, data)
    add("dist/index.js", eng.encode("utf-8"))
    add("package.json", (json.dumps(pkg, indent=2) + "\n").encode())
    for f in ("main.py", "web-shim.js", "plugin.json", "LICENSE"):
        add(f, open(src("plugin", f), "rb").read())

# the Scene Converter (experimental): its own download, plain files and an installer
cz = os.path.join(out, "decky-wall-scene-converter.zip"); CONV = os.path.join(HERE, "..", "converter")
with zipfile.ZipFile(cz, "w", zipfile.ZIP_DEFLATED) as z:
    for f in ("install.sh", "uninstall.sh", "scene_converter.py", "we_tex.py"):
        zi = zipfile.ZipInfo("decky-wall-scene-converter/" + f, (2026, 1, 1, 0, 0, 0)); zi.external_attr = (0o755 if f.endswith(".sh") else 0o644) << 16; zi.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(zi, open(os.path.join(CONV, f), "rb").read())

# self-check: every selector carries exactly this engine
for n in files:
    h = open(os.path.join(out, n), encoding="utf-8").read()
    assert base64.b64decode(re.search(r'const TPL_B64="([^"]+)"', h).group(1)).decode("utf-8") == eng, n
sha = lambda p: hashlib.sha256(open(p, "rb").read()).hexdigest()
print("engine", hashlib.sha256(eng.encode()).hexdigest()[:8])
for n in sorted(list(files) + [os.path.basename(zp), os.path.basename(cz)]):
    print(sha(os.path.join(out, n)), n)
