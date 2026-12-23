/* Web Wallpaper FS shim - WE web API + overlay + optional fake audio/mouse + background music.
   The three placeholder tokens below are replaced at bake (property defaults + config). */
(function(){try{
 var CFG=__CFG__;
 /* ---- overlay (dedupe + benign filter) ---- */
 var _errC={};
 function showErr(t){ if(!(CFG&&CFG.debug)) return; try{ var d=document.getElementById('__wefs_err');
   if(!d){ d=document.createElement('div'); d.id='__wefs_err';
     d.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:2147483647;max-height:42%;overflow:auto;background:rgba(130,0,0,.92);color:#fff;font:12px/1.4 monospace;padding:8px 10px;white-space:pre-wrap';
     (document.body||document.documentElement).appendChild(d); }
   _errC[t]=(_errC[t]||0)+1; var ks=Object.keys(_errC).slice(0,12);
   d.textContent=ks.map(function(k){return (_errC[k]>1?('('+_errC[k]+'x) '):'')+k;}).join("\n"); }catch(_){} }
 var BENIGN=/\.(mp3|m4a|mka|ogg|oga|wav|flac|aac|opus)(\?|$)|in\.php|histats|google-analytics|googletagmanager|doubleclick|\/collect\b|gtag\/js|translate\.google|translate_\d+dp|translateelement/i;
 window.addEventListener('error',function(e){
   if(e&&e.target&&(e.target.src||e.target.href)){ var u=''+(e.target.src||e.target.href||''), tag=(e.target.tagName||'').toUpperCase();
     if(!u||u===location.href||u===location.href.split('#')[0]) return; if(tag==='AUDIO'||BENIGN.test(u)) return;
     showErr('LOAD FAIL: '+u.split('/').slice(-1)[0]); }
   else { showErr('JS: '+((e&&e.message)||'')+' @'+(''+((e&&e.filename)||'')).split('/').slice(-1)[0]+':'+((e&&e.lineno)||'')); }
 },true);
 window.addEventListener('unhandledrejection',function(e){ showErr('PROMISE: '+(''+((e&&e.reason&&e.reason.message)||(e&&e.reason)||''))); });

 /* ---- WE user properties (fire on load, retry once) ---- */
 var SNAP=__SNAPSHOT__, listener=null, _retried=false;
 function fire(){ if(!listener)return;
   try{ listener.applyUserProperties && listener.applyUserProperties(JSON.parse(JSON.stringify(SNAP))); }
   catch(e){ if(!_retried){ _retried=true; setTimeout(fire,700); return; } showErr('applyUserProperties threw: '+e.message); return; }
   try{ listener.applyGeneralProperties && listener.applyGeneralProperties({fps:30}); }catch(e){}
 }
 function fireReady(){ if(document.readyState==='complete') setTimeout(fire,0); else window.addEventListener('load',function(){ setTimeout(fire,0); },{once:true}); }
 try{ Object.defineProperty(window,'wallpaperPropertyListener',{configurable:true,get:function(){return listener;},set:function(v){ listener=v; fireReady(); }}); }
 catch(e){ window.wallpaperPropertyListener=null; }

 /* ---- audio listener source: background music (real FFT) > fake beat > zeros ---- */
 var audioCb=null, _at=0, _an=null, _freq=null;
 window.wallpaperRegisterAudioListener=function(cb){ audioCb=cb; };
 setInterval(function(){ if(!audioCb)return; var a=new Array(128),i,j;
   if(CFG.bgm && _an){ _an.getByteFrequencyData(_freq); for(i=0;i<128;i++){ j=Math.floor((i%64)/64*_freq.length); a[i]=(_freq[Math.min(_freq.length-1,j)]||0)/255; } }
   else if(CFG.fakeAudio){ _at+=0.033; var beat=0.32+0.20*Math.sin(_at*Math.PI*2*1.1)+0.06*Math.sin(_at*Math.PI*2*0.37);
     for(i=0;i<128;i++){ var band=i%64, lo=Math.max(0,1-band/20); a[i]=Math.min(1, lo*0.5*beat + 0.05*Math.abs(Math.sin(_at*1.3+band*0.25)) + Math.random()*0.02); } }
   else { for(j=0;j<128;j++) a[j]=0; }
   try{ audioCb(a); }catch(e){} },33);

 /* ---- background music: play the baked track (looping) + wire its spectrum to the analyser ---- */
 if(CFG.bgm){
   var _au=new Audio(CFG.bgm); _au.loop=true; _au.preload='auto';
   var _ctx=null;
   function _startBgm(){ try{
     if(!_ctx){ var AC=window.AudioContext||window.webkitAudioContext; if(!AC)return; _ctx=new AC();
       var src=_ctx.createMediaElementSource(_au); _an=_ctx.createAnalyser(); _an.fftSize=256; _freq=new Uint8Array(_an.frequencyBinCount);
       src.connect(_an); _an.connect(_ctx.destination); }
     if(_ctx.state==='suspended') _ctx.resume();
     var p=_au.play(); if(p&&p.catch)p.catch(function(){});
   }catch(e){} }
   _startBgm();
   ['pointerdown','keydown','click','touchstart','visibilitychange','focus'].forEach(function(ev){ window.addEventListener(ev,_startBgm); });
   (document.readyState==='complete')?_startBgm():window.addEventListener('load',_startBgm,{once:true});
 }

 window.wallpaperRequestRandomFileForProperty=function(k,cb){};
 window.wallpaperRegisterMediaStatusListener=function(cb){ try{ cb&&cb({enabled:false}); }catch(e){} };
 window.wallpaperRegisterMediaPropertiesListener=function(){}; window.wallpaperRegisterMediaThumbnailListener=function(){};
 window.wallpaperRegisterMediaPlaybackListener=function(){}; window.wallpaperRegisterMediaTimelineListener=function(){};
 window.wallpaperMediaIntegration={PLAYBACK_PLAYING:0,PLAYBACK_PAUSED:1,PLAYBACK_STOPPED:2};
 window.wallpaperPluginListener={onPluginLoaded:function(){}};

 /* ---- optional synthetic cursor ---- */
 if(CFG.fakeMouse && !CFG.padMouse){
   var _mt=0,_mx=0,_my=0,_down=false,_cyc=0;
   function _disp(type,Ctor,el,extra){ try{ var o={clientX:_mx,clientY:_my,screenX:_mx,screenY:_my,bubbles:true,cancelable:true,composed:true,view:window,movementX:2,movementY:2}; if(extra)for(var k in extra)o[k]=extra[k]; el.dispatchEvent(new Ctor(type,o)); }catch(_){} }
   function _fm(){ _mt+=0.02; var W=innerWidth||1280,H=innerHeight||800;
     _mx=W*(0.5+0.42*Math.sin(_mt*0.7)+0.06*Math.sin(_mt*2.3)); _my=H*(0.5+0.42*Math.sin(_mt*0.9+1.3)+0.06*Math.cos(_mt*1.9));
     var el=document.elementFromPoint(Math.max(0,Math.min(W-1,_mx)),Math.max(0,Math.min(H-1,_my)))||document.body||document.documentElement;
     _cyc=(_cyc+1)%150;
     if(_cyc===0&&!_down){ _down=true; _disp('mousedown',MouseEvent,el,{button:0,buttons:1}); if(window.PointerEvent)_disp('pointerdown',PointerEvent,el,{button:0,buttons:1,pointerType:'mouse',isPrimary:true}); }
     if(_cyc===125&&_down){ _down=false; _disp('mouseup',MouseEvent,el,{button:0,buttons:0}); if(window.PointerEvent)_disp('pointerup',PointerEvent,el,{button:0,buttons:0,pointerType:'mouse',isPrimary:true}); }
     _disp('mousemove',MouseEvent,el,{buttons:_down?1:0}); if(window.PointerEvent)_disp('pointermove',PointerEvent,el,{buttons:_down?1:0,pointerType:'mouse',isPrimary:true});
     requestAnimationFrame(_fm);
   }
   (document.readyState==='complete')?requestAnimationFrame(_fm):window.addEventListener('load',function(){requestAnimationFrame(_fm);},{once:true});
 }

 /* ---- optional gamepad-driven cursor + on-screen pad readout ---- */
 if(CFG.padMouse){
   var _W=innerWidth||1280,_H=innerHeight||800,_cx=_W/2,_cy=_H/2,_pd=false;
   var _dot=document.createElement('div'); _dot.id='__wefs_cur';
   _dot.style.cssText='position:fixed;width:26px;height:26px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,.4);pointer-events:none;z-index:2147483647;transform:translate(-50%,-50%);box-shadow:0 0 10px rgba(0,0,0,.9)';
   _dot.style.left=_cx+'px'; _dot.style.top=_cy+'px';
   var _diag=document.createElement('div'); _diag.id='__wefs_pad';
   _diag.style.cssText='position:fixed;top:8px;right:8px;z-index:2147483647;pointer-events:none;font:12px monospace;color:#fff;background:rgba(0,0,0,.82);padding:4px 8px;border:1px solid #fff;border-radius:4px;white-space:nowrap';
   _diag.textContent='PADMOUSE on - waiting for gamepad';
   function _mount(){ var r=document.body||document.documentElement; if(r){ if(!_dot.parentNode)r.appendChild(_dot); if(!_diag.parentNode)r.appendChild(_diag); } }
   function _dz(v){ return Math.abs(v)<0.15?0:v; }
   function _pdisp(type,Ctor,extra){ try{ var el=document.elementFromPoint(Math.max(0,Math.min(_W-1,_cx)),Math.max(0,Math.min(_H-1,_cy)))||document.body||document.documentElement;
     var o={clientX:_cx,clientY:_cy,screenX:_cx,screenY:_cy,bubbles:true,cancelable:true,composed:true,view:window,movementX:0,movementY:0}; if(extra)for(var k in extra)o[k]=extra[k]; el.dispatchEvent(new Ctor(type,o)); }catch(_){} }
   function _pad(){ try{ _W=innerWidth||_W; _H=innerHeight||_H; _mount();
     var gps=(navigator.getGamepads&&navigator.getGamepads())||[], g=null, cnt=0;
     for(var i=0;i<gps.length;i++){ if(gps[i]){ cnt++; if(!g)g=gps[i]; } }
     var rx=0,ry=0,rt=0;
     if(g){ rx=_dz(g.axes[2]||0); ry=_dz(g.axes[3]||0); rt=(g.buttons[7]?(g.buttons[7].value||(g.buttons[7].pressed?1:0)):0);
       _cx=Math.max(0,Math.min(_W-1,_cx+rx*12)); _cy=Math.max(0,Math.min(_H-1,_cy+ry*12));
       var want=rt>0.3;
       if(want&&!_pd){ _pd=true; _pdisp('mousedown',MouseEvent,{button:0,buttons:1}); if(window.PointerEvent)_pdisp('pointerdown',PointerEvent,{button:0,buttons:1,pointerType:'mouse',isPrimary:true}); }
       if(!want&&_pd){ _pd=false; _pdisp('mouseup',MouseEvent,{button:0,buttons:0}); if(window.PointerEvent)_pdisp('pointerup',PointerEvent,{button:0,buttons:0,pointerType:'mouse',isPrimary:true}); }
     }
     _diag.textContent='PADMOUSE pads='+cnt+' R('+rx.toFixed(2)+','+ry.toFixed(2)+') RT='+(+rt).toFixed(2)+(_pd?' DRAW':'');
     _dot.style.left=_cx+'px'; _dot.style.top=_cy+'px'; _dot.style.background=_pd?'rgba(120,200,255,.7)':'rgba(255,255,255,.4)';
     _pdisp('mousemove',MouseEvent,{buttons:_pd?1:0}); if(window.PointerEvent)_pdisp('pointermove',PointerEvent,{buttons:_pd?1:0,pointerType:'mouse',isPrimary:true});
   }catch(e){ try{_diag.textContent='PADMOUSE err '+e.message;}catch(_){} } requestAnimationFrame(_pad); }
   _mount(); requestAnimationFrame(_pad);
 }

 /* ---- mute the WALLPAPER's own audio, UNLESS background music is on (then we want sound) ---- */
 if(!CFG.bgm){ /*LW321:mute2*/
(function(){try{
/* Live Wallpaper audio mute v2 (v3.2.1): wallpapers are silent behind Home.
   Locks the REAL muted state on (the old override hid the native setter, so nothing was muted). */
var P=window.HTMLMediaElement&&HTMLMediaElement.prototype;
var MD=P&&Object.getOwnPropertyDescriptor(P,"muted");
var mute=function(m){try{if(MD&&MD.set)MD.set.call(m,true);else m.muted=true;}catch(e){}try{m.volume=0;}catch(e){}};
try{if(MD&&MD.set&&MD.get){Object.defineProperty(P,"muted",{configurable:true,enumerable:MD.enumerable,get:function(){return MD.get.call(this);},set:function(v){MD.set.call(this,true);}});}}catch(e){}
try{if(P&&P.play){var op=P.play;P.play=function(){mute(this);return op.apply(this,arguments);};}}catch(e){}
var isM=function(t){return t&&(t.tagName==="AUDIO"||t.tagName==="VIDEO");};
try{["play","playing","loadstart","volumechange"].forEach(function(ev){document.addEventListener(ev,function(e){if(isM(e.target))mute(e.target);},true);});}catch(e){}
var sweep=function(r){try{var ns=r&&r.querySelectorAll?r.querySelectorAll("audio,video"):[];for(var i=0;i<ns.length;i++)mute(ns[i]);}catch(e){}};
try{new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var a=ms[i].addedNodes;for(var j=0;j<a.length;j++){var n=a[j];if(isM(n))mute(n);if(n.querySelectorAll)sweep(n);}}}).observe(document.documentElement||document,{childList:true,subtree:true});}catch(e){}
sweep(document);try{document.addEventListener("DOMContentLoaded",function(){sweep(document);});}catch(e){}
/* Web Audio: anything routed to the speakers goes through one gain-0 node (analysers upstream still see signal, so visualisers keep moving) */
try{var AC=window.AudioContext||window.webkitAudioContext;if(AC&&window.AudioNode&&AudioNode.prototype.connect){var oc=AudioNode.prototype.connect,od=AudioNode.prototype.disconnect;AudioNode.prototype.connect=function(dest){try{var ctx=this.context;if(ctx&&dest&&dest===ctx.destination){if(!ctx.__lwMute){ctx.__lwMute=ctx.createGain();ctx.__lwMute.gain.value=0;oc.call(ctx.__lwMute,dest);}var a=Array.prototype.slice.call(arguments);a[0]=ctx.__lwMute;oc.apply(this,a);return dest;}}catch(e){}return oc.apply(this,arguments);};if(od){AudioNode.prototype.disconnect=function(dest){try{var ctx=this.context;if(ctx&&dest&&dest===ctx.destination&&ctx.__lwMute){var a=Array.prototype.slice.call(arguments);a[0]=ctx.__lwMute;return od.apply(this,a);}}catch(e){}return od.apply(this,arguments);};}}}catch(e){}
}catch(e){}})();
 }
}catch(e){}})();
