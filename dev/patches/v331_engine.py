# v3.3.1: puts v331_video.js (videos that fail) next to the wallpaper engine, which is not edited: tests/frozen_test.py checks that.
# Found on a Steam Deck LCD (SteamOS 3.9.10, Decky 4.0.0) on 2026-12-28. Usage: python3 v331_engine.py ENGINE.js   (each edit must match exactly once)
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:90]); s = s.replace(a, b)
rep('const LOG = "[LIVE-BG]";\n', open(__file__.replace("v331_engine.py", "v331_video.js"), encoding="utf-8").read() + 'const LOG = "[LIVE-BG]";\n')
rep('src: injector.libItemUrl(e.file) + "#t=1", preload: "metadata", muted: true })', 'src: injector.libItemUrl(e.file) + "#t=1", preload: "metadata", muted: true, onError: lwPreviewError })')
rep('kid = J("video", { key: u, src: u, autoPlay: true,', 'kid = J("video", { key: u, src: u, onError: lwPreviewError, autoPlay: true,')
rep('LC_VERSION = "3.3.0"', 'LC_VERSION = "3.3.1"')
rep("engine v3.3.0", "engine v3.3.1")
open(p, "w", encoding="utf-8").write(s); print("patched", len(s))
