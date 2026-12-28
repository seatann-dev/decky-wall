# v3.3.1 selector: say why no wallpapers show up. Usage: python3 v331_selector.py FILE.html (both src/selector-*.html)
# On Linux the wallpapers come from the plugin folder (dist/workshop/431960, plugin 3.2.7 or later). With an older plugin the
# page connected, showed nothing and gave no reason (Steam Deck, 2026-12-28: selector 3.3.0 on plugin 3.2.6), and an install
# then left a 3.3.0 engine on a 3.2.6 plugin. And Chrome from Flathub can only open that folder with a one-time permission:
# without it Chrome says it can't open the folder, and the page can't tell that from Cancel, so it stayed silent too.
# Tests: tests/v331selector.test.js
import sys
p = sys.argv[1]; h = open(p, encoding="utf-8").read()
def rep(old, new, n=1):
    global h; c = h.count(old); assert c == n, (p, c, old[:90]); h = h.replace(old, new)
assert "LWC:wpmirror" in h, (p, "apply v327_wpmirror.py first")
rep(" async function pickPlugin(){",
    " function lwSay(x){ howto.style.display='block'; steps.innerHTML=''; result.innerHTML=x; }\n"
    " async function lwWhyEmpty(){ /*LWC:whyempty*/ if(!WP_UPLOAD||wpHandle||!pluginHandle||!(await permGranted(pluginHandle,'readwrite')))return; let old=false; try{ await pluginHandle.getFileHandle('web-shim.js'); }catch(e){ old=true; } if(wpHandle||LW_BUSY)return;\n"
    "  lwSay(old?'<span class=\"warn\"><b>Your Live Wallpaper plugin is older than this selector</b>, so it can\\u2019t show your wallpapers here. Install the latest <a href=\"https://github.com/seatann-dev/decky-wall/releases/latest\" target=\"_blank\" rel=\"noopener\">Live-Wallpaper zip</a> in Decky first, then reload this page.</span>'\n"
    "   :'<span class=\"warn\"><b>The plugin hasn\\u2019t shared any wallpapers yet.</b> Open Steam and wait a minute, then reload this page. Wallpapers on an SD card? Use <b>Wallpaper Engine folder\\u2026</b>.</span>'); }\n"
    " function lwPickHelp(e){ /*LWC:pickhelp*/ if(!WP_UPLOAD||!e||e.name!=='AbortError')return; lwSay('No folder chosen. <b>Did Chrome say it can\\u2019t open that folder?</b> Chrome from the Discover store needs permission once. Run this in Konsole, then close every Chrome window and open this page again:<br><code>flatpak override --user --filesystem=~/homebrew/plugins com.google.Chrome</code>'); }\n"
    " async function pickPlugin(){")
rep("setMsg();if(WP_UPLOAD&&!wpHandle)await lwUseMirror();try{libRead().then(renderLib);}catch(e){}}catch{}}", "setMsg();if(WP_UPLOAD&&!wpHandle&&!(await lwUseMirror()))await lwWhyEmpty();try{libRead().then(renderLib);}catch(e){}}catch(e){lwPickHelp(e);}}")
rep("if(await lwUseMirror())ok=true;else lwResumeUpload();}", "if(await lwUseMirror())ok=true;else{lwResumeUpload();lwWhyEmpty();}}")
open(p, "w", encoding="utf-8").write(h); print("patched", p)
