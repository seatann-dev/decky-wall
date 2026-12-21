# v3.2.7 Wallpaper Engine folder on Linux. Usage: python3 v327_wpupload.py FILE.html (both src/selector-*.html)
# Chrome 158+ refuses every folder under ~/.local/share in showDirectoryPicker ("can't open this folder because it
# contains system files"; chrome_file_system_access_permission_context.cc, "Block per-user application data"), and
# Steam keeps Workshop items in ~/.local/share/Steam/steamapps/workshop/content/431960. Symlinks are resolved, so a
# shortcut does not help. The upload-folder picker (<input webkitdirectory>) is not blocked, and the page only reads
# this folder, so on Linux the button opens that picker and a read-only stand-in hands the files to the unchanged
# code (entries / getDirectoryHandle / getFileHandle / getFile). An upload cannot be saved, so it is picked each visit.
# Other systems keep showDirectoryPicker. Tests: tests/v327wp.test.js
import sys
p = sys.argv[1]; h = open(p, encoding="utf-8").read()
def rep(old, new, n=1):
    global h; c = h.count(old); assert c == n, (p, c, old[:90]); h = h.replace(old, new)
for name in ("WP_UPLOAD", "lwUploadDir", "lwPickUpload", "lwWpInput", "lwFsErr"):
    assert h.count(name) == 0, (p, "already has", name)

rep("const HAS_FSA=!!window.showDirectoryPicker;",
    r"""const HAS_FSA=!!window.showDirectoryPicker;
 const WP_UPLOAD=HAS_FSA&&/linux/i.test((navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||'')&&!/android|cros/i.test(navigator.userAgent||''); /*LWC:wpupload*/
 if(WP_UPLOAD){const s=document.querySelector('p.sub');if(s)s.textContent=s.textContent.replace('Remembers both folders.','Remembers the plugin folder.');}
 function lwFsErr(name,msg){const e=new Error(msg);e.name=name;return e;}
 function lwUploadDir(files){ /* read-only stand-in for a folder handle, built from the files <input webkitdirectory> returns */
  const ok=async()=>'granted', no=(k,n,o)=>{if(k)return lwFsErr('TypeMismatchError',n);if(o&&o.create)return lwFsErr('NotAllowedError','read-only: '+n);return lwFsErr('NotFoundError',n);};
  const dir=(name)=>({kind:'directory',name,kids:new Map(),queryPermission:ok,requestPermission:ok,
   async getDirectoryHandle(n,o){const k=this.kids.get(n);if(k&&k.kind==='directory')return k;throw no(k,n,o);},
   async getFileHandle(n,o){const k=this.kids.get(n);if(k&&k.kind==='file')return k;throw no(k,n,o);},
   async *entries(){for(const e of [...this.kids])yield e;}, async *keys(){for(const k of [...this.kids.keys()])yield k;}, async *values(){for(const v of [...this.kids.values()])yield v;}});
  let root=null;
  for(const f of files){const ps=String(f.webkitRelativePath||'').split('/').filter(Boolean);if(ps.length<2)continue;if(!root)root=dir(ps[0]);let d=root;
   for(let i=1;i<ps.length-1&&d;i++){let k=d.kids.get(ps[i]);if(!k){k=dir(ps[i]);d.kids.set(ps[i],k);}d=k.kind==='directory'?k:null;}
   if(!d)continue;const fn=ps[ps.length-1];d.kids.set(fn,{kind:'file',name:fn,queryPermission:ok,requestPermission:ok,getFile:async()=>f});}
  return root;}
 let lwWpInput=null;
 function lwPickUpload(){ if(!lwWpInput){ lwWpInput=document.createElement('input'); lwWpInput.type='file'; lwWpInput.setAttribute('webkitdirectory',''); lwWpInput.multiple=true; lwWpInput.style.display='none';
   lwWpInput.addEventListener('change',function(){const fs=[...(lwWpInput.files||[])];const d=fs.length?lwUploadDir(fs):null;try{lwWpInput.value='';}catch{}if(!d)return;wpHandle=d;setMsg();scanAndRender();});
   document.body.appendChild(lwWpInput); }
  lwWpInput.click(); }""")

rep("apimsg.innerHTML=HAS_FSA?'Both folders are remembered between sessions. You allow access once per visit (browser rule).':",
    "apimsg.innerHTML=HAS_FSA?(WP_UPLOAD?'<b>Wallpaper Engine folder:</b> pick it on each visit. Chrome on Linux blocks folders under <code>~/.local/share</code>, where Steam keeps it, so this page opens it as an upload: Chrome asks to upload the files, but they stay on this computer. The plugin folder is remembered between sessions.':'Both folders are remembered between sessions. You allow access once per visit (browser rule).'):")

rep("async function pickWp(){if(LW_BUSY){lwBusyMsg();return;}try{wpHandle=",
    "async function pickWp(){if(LW_BUSY){lwBusyMsg();return;}if(WP_UPLOAD){lwPickUpload();return;} /*LWC:wpupload*/try{wpHandle=")

open(p, "w", encoding="utf-8").write(h)
print("patched", p)
