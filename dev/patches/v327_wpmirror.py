# v3.2.7 Linux: the Wallpaper Engine folder comes through the plugin folder (after v327_wpsaved.py).
# Usage: python3 v327_wpmirror.py FILE.html (both src/selector-*.html)
# Chrome 158+ refuses ~/.local/share in its folder picker, and an upload can't be remembered, so Reconnect needed an
# upload every visit (Sea, 2026-12-21: "usually reconnected the asset is shown automatic not to click upload again").
# The plugin backend (src/plugin/main.py, mirror_sync) now keeps dist/workshop/431960 as hard links of the Workshop
# folder. The page already remembers the plugin folder, so on Linux it reads the wallpapers from there: on load when
# access is already allowed, on Reconnect, and after Plugin folder… is picked. Without that folder (older plugin, or
# the page on another computer) Reconnect opens the upload window as before. Tests: tests/v327wp.test.js "shared folder".
import sys
p = sys.argv[1]; h = open(p, encoding="utf-8").read()
def rep(old, new, n=1):
    global h; c = h.count(old); assert c == n, (p, c, old[:90]); h = h.replace(old, new)
assert "LWC:wpsaved" in h, (p, "apply v327_wpsaved.py first")
assert "LWC:wpmirror" not in h, (p, "already applied")

# header and Reconnect row keep their usual text on Linux (both folders are remembered again)
rep("if(WP_UPLOAD){const s=document.querySelector('p.sub');if(s)s.textContent=s.textContent.replace('Remembers both folders.','Remembers the plugin folder.');"
    "const rs=document.querySelector('#resumeRow .mut');if(rs)rs.textContent='allow access, then pick the Wallpaper Engine folder in the window that opens (Chrome on Linux can\\'t remember that folder)';}",
    "async function lwMirror(){ /*LWC:wpmirror*/ if(!WP_UPLOAD||!pluginHandle||!(await permGranted(pluginHandle,'readwrite')))return null;"
    " try{ const d=await (await (await pluginHandle.getDirectoryHandle('dist')).getDirectoryHandle('workshop')).getDirectoryHandle('431960'); for await (const _e of d.entries()) return d; }catch(e){} return null; }"
    "\n async function lwUseMirror(){ const m=await lwMirror(); if(!m)return false; wpHandle=m; setMsg(); scanAndRender(); return true; }")

# the note says where the folder comes from on Linux
rep("(WP_UPLOAD?'<b>Wallpaper Engine folder:</b> pick it on each visit. Chrome on Linux blocks folders under <code>~/.local/share</code>, where Steam keeps it, so this page opens it as an upload: Chrome asks to upload the files, but they stay on this computer. The plugin folder is remembered between sessions.'",
    "(WP_UPLOAD?'<b>On Linux</b> the Wallpaper Engine folder comes through the plugin folder (Live Wallpaper 3.2.7 or later shares it), so both folders are remembered. Chrome on Linux blocks <code>~/.local/share</code>, where Steam keeps it, so <b>Wallpaper Engine folder…</b> opens it as an upload: Chrome asks to upload the files, but they stay on this computer.'")

# Reconnect: plugin folder first, then its shared Wallpaper Engine folder; the upload window only without it
rep("if(WP_UPLOAD&&!_wok)lwResumeUpload();if(_wok){ok=true;scanAndRender();}",
    "if(WP_UPLOAD&&!_wok){if(await lwUseMirror())ok=true;else lwResumeUpload();}if(_wok){ok=true;scanAndRender();}")

# page load: access already allowed -> the wallpapers show with no clicks
rep("if(pluginHandle&&await permGranted(pluginHandle,'readwrite')){ try{ await libRead(); renderLib(); }catch(e){} } } })();",
    "if(pluginHandle&&await permGranted(pluginHandle,'readwrite')){ try{ await libRead(); renderLib(); }catch(e){} } }"
    " if(WP_UPLOAD&&!wpHandle&&await lwUseMirror()&&(!scenesHandle||await permGranted(scenesHandle,'read')))resumeRow.style.display='none'; })();")

# Plugin folder… picked: its shared Wallpaper Engine folder comes with it
rep("pluginHandle=_h;await idbSet('plugin',pluginHandle);setMsg();try{libRead().then(renderLib);}catch(e){}}catch{}}",
    "pluginHandle=_h;await idbSet('plugin',pluginHandle);setMsg();if(WP_UPLOAD&&!wpHandle)await lwUseMirror();try{libRead().then(renderLib);}catch(e){}}catch{}}")

open(p, "w", encoding="utf-8").write(h)
print("patched", p)
