# The main wallpaper code is v3.2.7's, line for line (Sea, 2026-12-24: "just add this choosing to the plugin").
# v327-lines.json holds a hash of every line of v3.2.7's engine.js and main.py. New code may only stand BETWEEN those
# lines, never inside the wallpaper class, and only the lines listed here may differ. Usage: python3 frozen_test.py [engine.js] [main.py]
import hashlib, json, os, sys
H = os.path.dirname(os.path.abspath(__file__)); E = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, "../src/engine.js"); M = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, "../src/plugin/main.py")
old = json.load(open(os.path.join(H, "v327-lines.json"))); h = lambda l: hashlib.sha1(l.encode()).hexdigest()[:10]; bad = ok = 0
def check(c, m):
    global bad, ok
    if c: ok += 1
    else: bad += 1; print("  FAIL:", m)
def missing(name, new):
    """v3.2.7 line numbers that are gone or out of order in the new file, and where each kept line stands now."""
    n = [h(l) for l in new]; at, gone, pos = 0, [], {}
    for i, x in enumerate(old[name], 1):
        try: k = n.index(x, at)
        except ValueError: gone.append(i); continue
        if k - at > 700: gone.append(i); continue
        pos[i] = k; at = k + 1
    return gone, pos
e = open(E, encoding="utf-8").read().split("\n"); gone, pos = missing("engine.js", e)
# allowed: the debug log's version line (712), the Quick Access panel's own lines, the plugin's registration
first = next(i for i, l in enumerate(e) if l.startswith("class LiveInjector {")); last = next(i for i in range(first, len(e)) if e[i] == "}")
a = next(k for k, v in pos.items() if v == first); b = next(k for k, v in pos.items() if v == last)
check(all(pos.get(i) == first + i - a for i in range(a, b + 1)), "the wallpaper class is byte-identical to v3.2.7 and nothing was put inside it")
check(b - a > 400, "and that is the whole class (%d lines)" % (b - a + 1))
panel = [i for i in gone if i >= 712]; check(gone == panel, "nothing before the panel changed (%s)" % [i for i in gone if i < 712]); check(len(panel) <= 12, "only a few panel lines differ (%s)" % panel)
g, _ = missing("main.py", open(M, encoding="utf-8").read().split("\n")); check(g == [], "backend: every v3.2.7 line is still there, in order (%s)" % g)
print(("FAILED " if bad else "ALL PASS ") + "%d passed, %d failed" % (ok, bad)); sys.exit(1 if bad else 0)
