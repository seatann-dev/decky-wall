# v3.2.7 Reconnect on Linux (after v327_wpupload.py). Usage: python3 v327_wpresume.py FILE.html (both src/selector-*.html)
# An upload cannot be remembered, so on Linux "Reconnect saved folders" restored only the plugin folder and nothing
# loaded (Sea, 2026-12-21: "after reconnect wallpaper is not autoupload"). Now Reconnect asks for the saved folders first
# and then opens the Wallpaper Engine upload window in the same click. Opening that window uses up the click in Chrome
# (checked in Chrome 158), so it has to come last; if the click has expired (a slow answer to Chrome's prompt), the row
# says to click Wallpaper Engine folder… and focuses it. The row hides once the pick arrives. Tests: tests/v327wp.test.js
import sys
p = sys.argv[1]; h = open(p, encoding="utf-8").read()
def rep(old, new, n=1):
    global h; c = h.count(old); assert c == n, (p, c, old[:90]); h = h.replace(old, new)
assert "LWC:wpupload" in h, (p, "apply v327_wpupload.py first")
assert h.count("lwResumeUpload") == 0, (p, "already applied")

# Linux: the row says what Reconnect does
rep("if(WP_UPLOAD){const s=document.querySelector('p.sub');if(s)s.textContent=s.textContent.replace('Remembers both folders.','Remembers the plugin folder.');}",
    "if(WP_UPLOAD){const s=document.querySelector('p.sub');if(s)s.textContent=s.textContent.replace('Remembers both folders.','Remembers the plugin folder.');"
    "const rs=document.querySelector('#resumeRow .mut');if(rs)rs.textContent='allow access, then pick the Wallpaper Engine folder in the window that opens (Chrome on Linux can\\'t remember that folder)';}"
    "\n function lwResumeUpload(){ const ua=navigator.userActivation; if(!ua||ua.isActive){ lwPickUpload(); return; } /*LWC:wpresume*/"
    "\n  const rs=document.querySelector('#resumeRow .mut'); if(rs) rs.textContent='Now click Wallpaper Engine folder… (Chrome on Linux can\\'t remember that folder).'; try{ document.getElementById('pickwp').focus(); }catch(e){} }"
    "\n async function lwUploadDone(){ if(resumeRow.style.display==='none')return; if(pluginHandle&&!(await permGranted(pluginHandle,'readwrite')))return; resumeRow.style.display='none'; }")

# the pick arrives: the row goes away when the plugin folder is back too
rep("if(!d)return;wpHandle=d;setMsg();scanAndRender();});",
    "if(!d)return;wpHandle=d;setMsg();scanAndRender();lwUploadDone();});")

# Reconnect: saved folders first, then the Wallpaper Engine upload window (last: it uses up the click)
rep("if(pluginHandle)await permEnsure(pluginHandle,'readwrite');if(scenesHandle)await permEnsure(scenesHandle,'read');if(_wok){ok=true;scanAndRender();}",
    "if(pluginHandle)await permEnsure(pluginHandle,'readwrite');if(scenesHandle)await permEnsure(scenesHandle,'read');if(WP_UPLOAD&&!_wok)lwResumeUpload();if(_wok){ok=true;scanAndRender();}")

open(p, "w", encoding="utf-8").write(h)
print("patched", p)
