# v3.3.0 selectors: say when the plugin itself is too old to pick wallpapers in Game Mode. Usage: python3 v330_selector.py SELECTOR.html...
import sys
for p in sys.argv[1:]:
    s = open(p, encoding="utf-8").read()
    a = 'try{ await pluginHandle.getFileHandle("main.py"); return ""; }catch(e){'
    assert s.count(a) == 1, (p, s.count(a))
    s = s.replace(a, 'try{ await pluginHandle.getFileHandle("main.py"); /*LWC:gmpick*/ try{ await pluginHandle.getFileHandle("web-shim.js"); return ""; }catch(e){ return \'<li><b>New in v3.3.0: choose wallpapers in Game Mode</b>, with no trip to the desktop. Install the latest <a href="https://github.com/seatann-dev/decky-wall/releases/latest" target="_blank" rel="noopener">Live-Wallpaper zip</a> to get it.</li>\'; } }catch(e){')
    open(p, "w", encoding="utf-8").write(s); print("patched", p)
