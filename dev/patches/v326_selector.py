# v3.2.6 selector changes (AUDIT-v3.2.5.md S1, S2, S7, S13, S14, S15). Usage: python3 v326_selector.py FILE.html
# Applies to both src/selector-full.html and src/selector-showcase.html (same code, different page chrome).
import sys
p = sys.argv[1]; h = open(p, encoding="utf-8").read()
def rep(old, new, n=1):
    global h; c = h.count(old); assert c == n, (p, c, old[:90]); h = h.replace(old, new)

NEED = '<span class="warn">Set the <b>Plugin folder</b> first (your Live Wallpaper folder), then try again.</span>'
# S2 "Use this" needs the plugin folder, like "+ Library" (the no-folder download bake could wipe per-game picks
# and loads whole videos into memory). A warning on the card instead of alert(), so the tile shows "⚠ Not installed".
rep(" async function useInner(c,propsOverride){\n   howto.style.display='block'; steps.innerHTML='';",
    " async function useInner(c,propsOverride){\n   howto.style.display='block'; steps.innerHTML=''; LW_BAK=false;\n   if(!(HAS_FSA&&pluginHandle)){ result.innerHTML='" + NEED + "'; return; } /*LWC:needplugin*/")
rep('async function libAddInner(c){ if(!(HAS_FSA&&pluginHandle)){ alert("Set the Plugin folder first (your Live Wallpaper folder)."); return; }',
    "async function libAddInner(c){ if(!(HAS_FSA&&pluginHandle)){ howto.style.display='block'; steps.innerHTML=''; result.innerHTML='" + NEED + "'; return; } /*LWC:needplugin*/")

# S1 tile status: a finished job (✓ / ⚠ / Cancelled) ends the job, so later unrelated messages can't stamp that tile,
# and "Cancelled" no longer leaves the tile spinning on "Installing…"
rep("setShown({name:job.name,cls:'st-ok',text:'✓ Installed — now go to Game Mode'},9000); }",
    "setShown({name:job.name,cls:'st-ok',text:'✓ Installed — now go to Game Mode'},9000); job=null; } /*LWC:jobend*/")
rep("setShown({name:job.name,cls:'st-ok',text:/^✓ Added/.test(tx)?'✓ Added to library':tx.slice(0,60)},7000); }",
    "setShown({name:job.name,cls:'st-ok',text:/^✓ Added/.test(tx)?'✓ Added to library':tx.slice(0,60)},7000); job=null; }")
rep("else if(warn){ job.running=false; setShown({name:job.name,cls:'st-warn',text:'⚠ Not installed',warn:true}); }",
    "else if(warn){ job.running=false; setShown({name:job.name,cls:'st-warn',text:'⚠ Not installed',warn:true}); job=null; }\n"
    "     else if(/^Cancelled/.test(tx)){ setShown({name:job.name,cls:'st-info',text:'Cancelled'},4000); job=null; }")

# S7 back up the old index.js by streaming the file, not reading it all into one string (can be ~100 MB)
rep("try{const cur=await dist.getFileHandle('index.js');const t=await (await cur.getFile()).text();const b=await dist.getFileHandle('index.js.bak',{create:true});const bw=await b.createWritable();await bw.write(t);await bw.close();}catch{}",
    "try{const cur=await dist.getFileHandle('index.js');const b=await dist.getFileHandle('index.js.bak',{create:true});const bw=await b.createWritable();await bw.write(await cur.getFile());await bw.close();LW_BAK=true;}catch{} /*LWC:bakstream*/")
# S14 only say "previous saved as index.js.bak" when the backup really worked
rep('try{const b=await dist.getFileHandle("index.js.bak",{create:true});const bw=await b.createWritable();await bw.write(file);await bw.close();}catch(e){}',
    'try{const b=await dist.getFileHandle("index.js.bak",{create:true});const bw=await b.createWritable();await bw.write(file);await bw.close();LW_BAK=true;}catch(e){}')
rep("(previous saved as index.js.bak)</li>'", "'+(LW_BAK?'(previous saved as index.js.bak)':'')+'</li>'", n=3)
rep(" var LW_SESSION_BAKES=0;", " var LW_SESSION_BAKES=0, LW_BAK=false; /*LWC:bakmsg*/")

# S13 re-picking the folder during a scan: the older scan stops instead of rendering thumbnails the new scan revoked
rep("   if(!wpHandle) return; if(!(await permEnsure(wpHandle,'read'))) return;\n   if(window.LWshowcase)window.LWshowcase(true);",
    "   if(!wpHandle) return; if(!(await permEnsure(wpHandle,'read'))) return; const gen=(scanAndRender.gen=(scanAndRender.gen||0)+1); /*LWC:scangen*/\n   if(window.LWshowcase)window.LWshowcase(true);")
rep("       if(dh.kind!=='directory') continue;\n", "       if(gen!==scanAndRender.gen) return; if(dh.kind!=='directory') continue;\n")
rep("   if(window.LWshowcase)window.LWshowcase(false);\n   gallery.innerHTML='';", "   if(gen!==scanAndRender.gen) return;\n   if(window.LWshowcase)window.LWshowcase(false);\n   gallery.innerHTML='';")

# S15 the help text predates chunked copying
rep("Videos embed whole, so keep them small — under ~40 MB (compress large ones with ffmpeg).",
    "Videos are copied into the plugin folder; very large ones (over ~60 MB) can load slowly on the handheld, so compress big ones with ffmpeg.")
open(p, "w", encoding="utf-8").write(h); print("ok", p)
