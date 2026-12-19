# v3.2.7 "Scene update" selector changes. Usage: python3 v327_selector.py FILE.html
# Applies to both src/selector-full.html and src/selector-showcase.html (same code, different page chrome).
# A scene whose Workshop ID has a converted video in the "Converted scenes folder" bakes as that video
# (same use()/libAdd() path, so the bytes match a Video-tab bake). Tests: tests/v327scene.test.js
import sys
p = sys.argv[1]; h = open(p, encoding="utf-8").read()
def rep(old, new, n=1):
    global h; c = h.count(old); assert c == n, (p, c, old[:90]); h = h.replace(old, new)

# After picking the scenes folder, the rescan lands on the Scene tab (not the default Video tab)
rep("setTab(counts.video?'video':(counts.web?'web':'scene'));",
    "const _want=scanAndRender.want; scanAndRender.want=null; setTab(_want||(counts.video?'video':(counts.web?'web':'scene'))); /*LWC:scenes*/")

# Help text
rep("Only <b>Video</b> and <b>Web</b> wallpapers are supported. <b>Scene</b> wallpapers (Wallpaper Engine <code>.pkg</code> puppets) are not — they need Wallpaper Engine’s own renderer. Scene support may come in a future update.",
    "<b>Video</b> and <b>Web</b> wallpapers bake directly. <b>Scene</b> wallpapers (Wallpaper Engine <code>.pkg</code> puppets) need Wallpaper Engine’s own renderer, so they play as a looping video once converted: pick your <b>Converted scenes folder</b> in the Scene tab. The converter is not public yet.")

# Scene tab note + folder button
rep("""n.innerHTML='<b class="warn">Scene wallpapers are not supported.</b> Shown so you can see what you have — only <b>Video</b> and <b>Web</b> can be baked.'; tiles.appendChild(n); }""",
    "n.textContent='Scenes play as a looping video once converted. The converter is not public yet. '; const sb=document.createElement('button'); sb.type='button'; sb.className='sec'; sb.style.marginLeft='8px'; sb.textContent='Converted scenes folder…'; sb.onclick=pickScenes; const sp=document.createElement('span'); sp.className='pill '+(scenesHandle?'on':'off'); sp.style.marginLeft='6px'; sp.textContent=scenesHandle?scenesHandle.name:'not set'; n.append(sb,sp); tiles.appendChild(n); } /*LWC:scenes*/")

# Tile label + buttons: a converted scene gets a video card (scene ID + title, the converted folder + meta)
rep("'Scene · not supported');", "(c.conv?'Converted ✓':'Not converted yet'));")
rep("if(c.type!=='scene'){ const foot=",
    "if(c.type!=='scene'||c.conv){ const vc=(c.type==='scene')?{id:c.id,title:c.title,type:'video',dirH:c.conv.dirH,meta:c.conv.meta,thumb:c.thumb}:c; /*LWC:scenecard*/ const foot=")
rep("btn.onclick=function(){use(c);}", "btn.onclick=function(){use(vc);}")
rep("lb.onclick=function(){libAdd(c);}", "lb.onclick=function(){libAdd(vc);}")

# Scan: match scenes to converted videos once per scan
rep("cards.sort((a,b)=>a.title.localeCompare(b.title));",
    "cards.sort((a,b)=>a.title.localeCompare(b.title));\n   let _conv=new Map(); if(cards.some(function(c){return c.type==='scene';})){ try{ _conv=await scenesIndex(); }catch{} if(gen!==scanAndRender.gen) return; } cards.forEach(function(c){ if(c.type==='scene') c.conv=_conv.get(c.id)||null; }); /*LWC:scenes*/")

# The folder: handle, index, picker
rep(" async function resume(){",
    " let scenesHandle=null; /*LWC:scenes*/\n"
    " async function scenesIndex(){ const m=new Map(); if(!scenesHandle||!(await permGranted(scenesHandle,'read'))) return m;\n"
    "   for await (const [name,dh] of scenesHandle.entries()){ if(dh.kind!=='directory') continue; let meta; try{ meta=JSON.parse(await (await (await dh.getFileHandle('project.json')).getFile()).text()); }catch{ continue; }\n"
    "     if(!meta||typeof meta!=='object'||String(meta.type||'').toLowerCase()!=='video') continue; let vh=null; try{ vh=await videoHandle({dirH:dh,meta}); }catch{} if(vh) m.set(name,{dirH:dh,meta}); }\n"
    "   return m; }\n"
    " async function pickScenes(){if(LW_BUSY){lwBusyMsg();return;}try{scenesHandle=await window.showDirectoryPicker({id:'scenes',mode:'read'});await idbSet('scenes',scenesHandle);scanAndRender.want='scene';scanAndRender();}catch{}}\n"
    " async function resume(){")
# Reconnect also re-grants the scenes folder: order Workshop -> plugin (2nd, as in v3.2.6) -> scenes, then the rescan that reads it
rep("let ok=false;if(wpHandle&&await permEnsure(wpHandle,'read')){ok=true;scanAndRender();}if(pluginHandle)await permEnsure(pluginHandle,'readwrite');",
    "let ok=false;const _wok=!!(wpHandle&&await permEnsure(wpHandle,'read'));if(pluginHandle)await permEnsure(pluginHandle,'readwrite');if(scenesHandle)await permEnsure(scenesHandle,'read');if(_wok){ok=true;scanAndRender();}")
# Restore the saved folder on load; ask to reconnect if its permission lapsed
rep("try{pluginHandle=await idbGet('plugin')||null;}catch{} setMsg();",
    "try{pluginHandle=await idbGet('plugin')||null;}catch{} try{scenesHandle=await idbGet('scenes')||null;}catch{} setMsg(); if(scenesHandle&&!(await permGranted(scenesHandle,'read')))resumeRow.style.display='flex';")

open(p, "w", encoding="utf-8").write(h)
print("patched", p)
