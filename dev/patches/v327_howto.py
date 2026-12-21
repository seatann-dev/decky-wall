# v3.2.7 Linux: the "How to use" box matches the shared Wallpaper Engine folder (after v327_wpmirror.py).
# Usage: python3 v327_howto.py FILE.html (both src/selector-*.html)
# With plugin 3.2.7 the wallpapers come through the plugin folder, so on Linux step 2 is Plugin folder… and
# Wallpaper Engine folder… (the upload window) is only for an SD card or an older plugin. Other systems unchanged.
# Tests: tests/v327wp.test.js "How to use".
import sys
p = sys.argv[1]; h = open(p, encoding="utf-8").read()
def rep(old, new, n=1):
    global h; c = h.count(old); assert c == n, (p, c, old[:90]); h = h.replace(old, new)
assert "LWC:wpmirror" in h, (p, "apply v327_wpmirror.py first")
assert "LWC:howto" not in h, (p, "already applied")
rep("\n async function lwUseMirror(){",
    "\n if(WP_UPLOAD){ const hs=document.querySelectorAll('.hu-steps li'); if(hs.length===4){ /*LWC:howto*/"
    " hs[1].innerHTML='<b>Plugin folder…</b> → pick your installed <code>Live Wallpaper</code> plugin folder. Your wallpapers come with it: the plugin (3.2.7 or later) shares the Wallpaper Engine folder.';"
    " hs[2].innerHTML='Wallpapers on an SD card, or an older plugin? <b>Wallpaper Engine folder…</b> → pick the <code>431960</code> folder in Chrome\\'s upload window (the files stay on this computer).'; } }"
    "\n async function lwUseMirror(){")
open(p, "w", encoding="utf-8").write(h)
print("patched", p)
