# v3.2.7 Linux: ignore a Wallpaper Engine folder saved by an older version (after v327_wpresume.py).
# Usage: python3 v327_wpsaved.py FILE.html (both src/selector-*.html)
# Before Chrome 158 the page saved the 431960 folder handle under 'wp'. Chrome now blocks reading it, but the page still
# restored it on load: the pill said 431960, Reconnect asked for it instead of opening the upload window, and the scan
# found nothing ("No wallpapers found here"; Sea, 2026-12-21). On Linux the page now never restores 'wp' (the saved
# entry is left as it is). Tests: tests/v327wp.test.js "old saved folder".
import sys
p = sys.argv[1]; h = open(p, encoding="utf-8").read()
def rep(old, new, n=1):
    global h; c = h.count(old); assert c == n, (p, c, old[:90]); h = h.replace(old, new)
assert "LWC:wpresume" in h, (p, "apply v327_wpresume.py first")
assert "LWC:wpsaved" not in h, (p, "already applied")
rep("try{wpHandle=await idbGet('wp')||null;}catch{}",
    "if(!WP_UPLOAD){try{wpHandle=await idbGet('wp')||null;}catch{}} /*LWC:wpsaved*/")
open(p, "w", encoding="utf-8").write(h)
print("patched", p)
