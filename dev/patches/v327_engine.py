# v3.2.7 engine: version header only (no logic change). Usage: python3 v327_engine.py src/engine.js
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = "Decky.wall debug log \\u2014 engine v3.2.6"; assert s.count(old) == 1, s.count(old)
open(p, "w", encoding="utf-8").write(s.replace(old, "Decky.wall debug log \\u2014 engine v3.2.7")); print("patched", p)
