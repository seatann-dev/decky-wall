const manifest = {"name":"Live Wallpaper"};
const API_VERSION = 2;
const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
if (!internalAPIConnection) {
    throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
}
let api;
try {
    api = internalAPIConnection.connect(API_VERSION, manifest.name);
}
catch {
    api = internalAPIConnection.connect(1, manifest.name);
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
}
if (api._version != API_VERSION) {
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
}
const definePlugin = (fn) => {
    return (...args) => {
        return fn(...args);
    };
};

var DefaultContext = {
  color: undefined,
  size: undefined,
  className: undefined,
  style: undefined,
  attr: undefined
};
var IconContext = SP_REACT.createContext && /*#__PURE__*/SP_REACT.createContext(DefaultContext);

var _excluded = ["attr", "size", "title"];
function _objectWithoutProperties(e, t) { if (null == e) return {}; var o, r, i = _objectWithoutPropertiesLoose(e, t); if (Object.getOwnPropertySymbols) { var n = Object.getOwnPropertySymbols(e); for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]); } return i; }
function _objectWithoutPropertiesLoose(r, e) { if (null == r) return {}; var t = {}; for (var n in r) if ({}.hasOwnProperty.call(r, n)) { if (-1 !== e.indexOf(n)) continue; t[n] = r[n]; } return t; }
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), true).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function Tree2Element(tree) {
  return tree && tree.map((node, i) => /*#__PURE__*/SP_REACT.createElement(node.tag, _objectSpread({
    key: i
  }, node.attr), Tree2Element(node.child)));
}
function GenIcon(data) {
  return props => /*#__PURE__*/SP_REACT.createElement(IconBase, _extends({
    attr: _objectSpread({}, data.attr)
  }, props), Tree2Element(data.child));
}
function IconBase(props) {
  var elem = conf => {
    var attr = props.attr,
      size = props.size,
      title = props.title,
      svgProps = _objectWithoutProperties(props, _excluded);
    var computedSize = size || conf.size || "1em";
    var className;
    if (conf.className) className = conf.className;
    if (props.className) className = (className ? className + " " : "") + props.className;
    return /*#__PURE__*/SP_REACT.createElement("svg", _extends({
      stroke: "currentColor",
      fill: "currentColor",
      strokeWidth: "0"
    }, conf.attr, attr, svgProps, {
      className: className,
      style: _objectSpread(_objectSpread({
        color: props.color || conf.color
      }, conf.style), props.style),
      height: computedSize,
      width: computedSize,
      xmlns: "http://www.w3.org/2000/svg"
    }), title && /*#__PURE__*/SP_REACT.createElement("title", null, title), props.children);
  };
  return IconContext !== undefined ? /*#__PURE__*/SP_REACT.createElement(IconContext.Consumer, null, conf => elem(conf)) : elem(DefaultContext);
}

// THIS FILE IS AUTO GENERATED
function FaPhotoVideo (props) {
  return GenIcon({"attr":{"viewBox":"0 0 640 512"},"child":[{"tag":"path","attr":{"d":"M608 0H160a32 32 0 0 0-32 32v96h160V64h192v320h128a32 32 0 0 0 32-32V32a32 32 0 0 0-32-32zM232 103a9 9 0 0 1-9 9h-30a9 9 0 0 1-9-9V73a9 9 0 0 1 9-9h30a9 9 0 0 1 9 9zm352 208a9 9 0 0 1-9 9h-30a9 9 0 0 1-9-9v-30a9 9 0 0 1 9-9h30a9 9 0 0 1 9 9zm0-104a9 9 0 0 1-9 9h-30a9 9 0 0 1-9-9v-30a9 9 0 0 1 9-9h30a9 9 0 0 1 9 9zm0-104a9 9 0 0 1-9 9h-30a9 9 0 0 1-9-9V73a9 9 0 0 1 9-9h30a9 9 0 0 1 9 9zm-168 57H32a32 32 0 0 0-32 32v288a32 32 0 0 0 32 32h384a32 32 0 0 0 32-32V192a32 32 0 0 0-32-32zM96 224a32 32 0 1 1-32 32 32 32 0 0 1 32-32zm288 224H64v-32l64-64 32 32 128-128 96 96z"},"child":[]}]})(props);
}

// injector.ts — frontend-only. Mounts a BAKED wallpaper (no server): a <video>
// (data-URI mp4/webm) or an <iframe srcdoc> (self-contained web wallpaper HTML),
// over the largest full-screen art layer across every Steam document. Pauses in-game.

const WRAP = "lw-bg-wrap", REL = "lw-bg-rel", STYLE = "lw-bg-style", LOG$1 = "[LIVE-BG]", MAX = 1;
const HOST_CSS = `
.${REL}{position:relative !important}
.${WRAP}{position:absolute !important;z-index:1 !important;pointer-events:none !important;display:block !important;overflow:hidden !important;background:#000 !important}
.${WRAP}>video,.${WRAP}>iframe{width:100% !important;height:100% !important;display:block !important;border:0 !important}
.${WRAP}>.lw-bg-dim{position:absolute !important;inset:0 !important;background:#000 !important;pointer-events:none !important}\n.lw-hero-hide{visibility:hidden !important}\nhtml.lw-kill-hero img[src*="_hero"]{visibility:hidden !important}\n.lw-bg-iso{isolation:isolate !important}`;
function parseAppId(u){ if(!u) return null; u=String(u); if(/^(url\(["']?)?data:|\/plugins\//.test(u)) return null; /*LW321:noplugin*/ var m = u.match(/(?:apps|librarycache)\/(\d+)/) || u.match(/\/assets\/(\d+)\//) /*LW326:assetsid*/ || u.match(/\/libraryhero(?:blur)?\/(\d+)\//) /*LW326b:libraryhero*/ || u.match(/\/(\d+)_(?:library_hero|hero|header|library_600x900|logo)/) || u.match(/(\d{4,})/); return m?m[1]:null; }
var PG_KEY="live-wallpaper.pergame.v1";
function lwRetireMedia(el, win){ try{ if(!el) return; el.__lwDead=true; /*LW322:dead*/ if(el.tagName==="VIDEO"||el.tagName==="AUDIO"){ try{ el.pause(); }catch(e){} try{ if(el.__lwBlob) ((win&&win.URL)||URL).revokeObjectURL(el.__lwBlob); el.__lwBlob=null; }catch(e){} try{ el.removeAttribute("src"); el.load(); }catch(e){} } else if(el.tagName==="IFRAME"){ try{ el.src="about:blank"; }catch(e){} } el.remove(); }catch(e){} }
function lwKeyOf(p){ if(!p) return "OFF"; var _m = p.video || p.url; if(_m){ _m = String(_m); return _m.length > 2048 ? ("d:" + _m.length + ":" + _m.slice(0, 64) + _m.slice(-256)) : ("v:" + _m); } if(p.html) return "h:"+(p.title||"")+":"+p.html.length; return "none"; } /*LW321:keyof*/
const DEF_KEY="live-wallpaper.homedefault.v1";
function defLoad(){ try{ return localStorage.getItem(DEF_KEY)||""; }catch(e){ return ""; } }
function defSave(v){ try{ if(v) localStorage.setItem(DEF_KEY,v); else localStorage.removeItem(DEF_KEY); }catch(e){} lwBEPersistNow(); /*LW321:lsindep*/ }
var _lwPgPre = null, _lwDefPre; /*LW326:preedits*/
function pgLoad(){ try{ return JSON.parse(localStorage.getItem(PG_KEY))||{}; }catch(e){ return {}; } }
function pgSave(m){ try{ localStorage.setItem(PG_KEY, JSON.stringify(m)); }catch(e){} lwBEPersistNow(); }
var LW_TEST_URL="http://localhost:1337/plugins/"+encodeURIComponent("Live Wallpaper")+"/dist/test.mp4";
var LW_LIB_B64="";
function lwParseLib(){ try{ if(!LW_LIB_B64) return []; var s=atob(LW_LIB_B64), u=new Uint8Array(s.length); for(var i=0;i<s.length;i++) u[i]=s.charCodeAt(i); var a=JSON.parse(new TextDecoder().decode(u)); return Array.isArray(a)?a:((a&&a.items)||[]); }catch(e){ return []; } }
function appName(id, win){ try{ var cands=[]; if(win) cands.push(win); try{ if(typeof window!=="undefined") cands.push(window); }catch(e){} try{ var ds=collectDocs(); for(var q=0;q<ds.length;q++) cands.push(ds[q].defaultView||ds[q]); }catch(e){} for(var i=0;i<cands.length;i++){ var w=cands[i]; try{ var as=w&&w.appStore; if(as&&as.GetAppOverviewByAppID){ var o=as.GetAppOverviewByAppID(Number(id)); if(o&&(o.display_name||o.name)) return o.display_name||o.name; } }catch(e){} } }catch(e){} return ""; }
function collectDocs() {
    const set = new Set();
    const add = (d) => { if (d && d.body)
        set.add(d); };
    try {
        add(document);
    }
    catch { }
    try {
        add(DFL.findSP()?.document);
    }
    catch { }
    try {
        const t = DFL.getGamepadNavigationTrees?.();
        if (Array.isArray(t))
            for (const x of t) {
                try {
                    add(x?.Root?.Element?.ownerDocument);
                }
                catch { }
            }
    }
    catch { }
    try {
        const ws = DFL.Router?.WindowStore;
        const rs = [];
        if (ws) {
            if (ws.GamepadUIMainWindowInstance)
                rs.push(ws.GamepadUIMainWindowInstance);
            if (Array.isArray(ws.SteamUIWindows))
                rs.push(...ws.SteamUIWindows);
            if (Array.isArray(ws.OverlayWindows))
                rs.push(...ws.OverlayWindows);
        }
        for (const r of rs) {
            try {
                add(r?.BrowserWindow?.document);
            }
            catch { }
        }
    }
    catch { }
    try {
        add(window.SteamUIStore?.GetFocusedWindowInstance?.()?.BrowserWindow?.document);
    }
    catch { }
    for (const d of [...set]) {
        try {
            d.querySelectorAll("iframe").forEach((f) => { try {
                add(f.contentDocument);
            }
            catch { } });
        }
        catch { }
    }
    return [...set];
}
function gameRunning() { try {
    var a = DFL.Router?.MainRunningApp; if (!a) return false;
    /*LW326b:stale*/ try { var o = appStore.GetAppOverviewByAppID(Number(a.appid)); if (o && o.display_status === 11) return false; } catch (e) { }
    return true;
}
catch {
    return false;
} }
/*LW322:route*/ function lwRoutePaths() { var o = []; try { var gw = DFL.Router?.WindowStore?.GamepadUIMainWindowInstance; try { var h = gw?.m_history?.location?.pathname; if (h) o.push("h" + String(h)); } catch (e) { } try { var b = gw?.BrowserWindow?.location?.pathname; if (b) o.push("b" + String(b)); } catch (e) { } } catch (e) { } try { var s = DFL.findSP?.()?.location?.pathname; if (s) o.push("s" + String(s)); } catch (e) { } return o; }
function lwRouteAppId() { var ps = lwRoutePaths(); for (var i = 0; i < ps.length; i++) { var m = /\/library\/app\/(\d+)/.exec(ps[i]); if (m) return m[1]; } return null; } /*LW325:gpsize*/
function lwOnAppPage() { var ps = lwRoutePaths(); for (var i = 0; i < ps.length; i++) { if (ps[i].indexOf("/library/app/") >= 0) return true; } return false; }
var _lwLog = []; var _lwT0 = Date.now(); function lwLog(s){ try{ _lwLog.push(((Date.now()-_lwT0)/1000).toFixed(2)+"s "+s); if(_lwLog.length>800) _lwLog.splice(0,_lwLog.length-800); }catch(e){} } /*LW323:log*/
function lwElId(el){ try{ return parseAppId(el.currentSrc||el.src||"")||(el.tagName||"?"); }catch(e){ return "?"; } }
class LiveInjector {
    constructor(p, pauseInGame, cfg) {
        this.p = p;
        this.cfg = cfg;
        this.mounts = [];
        this.timer = 0;
        this.diagTimer = 0;
        this.running = false;
        this.paused = false;
        this.pauseInGame = true;
        this.styled = new WeakSet();
        this.pilled = false;
        this.observed = new WeakSet();
        this.observers = [];
        this.moTimer = 0;
        this.pauseInGame = pauseInGame;
        this.baseP = p;
        this._curKey = lwKeyOf(p);
        this._suspend = false;
        this.lib = lwParseLib();
        this._bakedP = p;
        this._homeDefId = "";
        try { this._applyHomeDefault(); } catch (e) { }
    }
    setConfig(c) { Object.assign(this.cfg, c); for (const m of this.mounts)
        this.styleMount(m); }
    setPauseInGame(b) { this.pauseInGame = b; }
    setAllGames(on){ var off=(on===false); if(off===!!this.defOff) return; this.defOff=off; try{ this.applyForFocus(); }catch(e){} try{ for(var i=0;i<this.mounts.length;i++) this.applyPerGame(this.mounts[i]); }catch(e){} } /*LW322:allgames*/
    setPerGame(on) { var off = (on === false); if (off === !!this.perGameOff) return; this.perGameOff = off; try { this.applyForFocus(); } catch (e) { } try { for (var i = 0; i < this.mounts.length; i++) this.applyPerGame(this.mounts[i]); } catch (e) { } }
    setShowPill(b) { this._noPill = !b; if (!b) { try { (this.mounts || []).forEach((m) => { try { m.doc.getElementById("lw-bg-pill")?.remove(); } catch (e) { } }); } catch (e) { } } }
    setPayload(p) { this.p = p; if (!(this._spare && p && this._spare.key === lwKeyOf(p))) this._dropSpare(); /*LW324:park*/ for (const m of [...this.mounts])
        this.removeMount(m); this.mounts = []; }
    reload() { this._dropSpare(); for (const m of [...this.mounts])
        this.removeMount(m); this.mounts = []; this.pilled = false; if (this.running)
        this.tick(); }
    has() { return !!(this.p && this.p.type && ((this.p.type === "video" && this.p.video) || (this.p.type === "web" && (this.p.html || this.p.url)))); }
    styleMount(m) { try {
        if ((m.kind === "video" || m.kind === "web") && m.media) { /*LW323:weblook*/
            const v = m.media;
            if (m.kind === "video") v.style.objectFit = this.cfg.fit || "cover";
            const _b = (this.cfg.bright ?? 100); v.style.filter = (_b > 100) ? ("brightness(" + ((_b / 100).toFixed(2)) + ")") : ""; /*LW323:brightfold*/
            v.style.transformOrigin = "center center";
            const _gpm = (this.gamePageOn === true && lwOnAppPage()); /*LW325:gppos*/
            const _z = _gpm ? 100 : (this.cfg.zoom ?? 100), _x = _gpm ? 0 : (this.cfg.offx ?? 0), _y = _gpm ? 0 : (this.cfg.offy ?? 0);
            { let _gy = Number(this.cfg.gpY ?? 50); try { var _gid = lwRouteAppId(); var _pm = this.cfg.gpPg; if (_gid && _pm && _pm[_gid] != null) _gy = Number(_pm[_gid]); } catch (e) { } /*LW325:gpgame*/ if (!isFinite(_gy)) _gy = 50; v.style.objectPosition = (_gpm && m.kind === "video") ? ("50% " + Math.max(0, Math.min(100, _gy)) + "%") : ""; }
            v.style.transform = (m.kind === "web" && _z === 100 && !_x && !_y) ? "" : ("translate(" + _x + "%," + _y + "%) scale(" + ((_z / 100).toFixed(3)) + ")");
        }
        m.dim.style.opacity = (1 - (1 - (this.cfg.dim ?? 0) / 100) * Math.min(1, (this.cfg.bright ?? 100) / 100)).toFixed(3); /*LW323:brightfold*/
    }
    catch { } }
    start() { if (this.running)
        return; this.running = true; try { this._warmup(); } catch (e) { } try { this._sweepForeign(); } catch (e) { } const w = (typeof window !== "undefined" ? window : globalThis); this.rate = 900; this.timer = (w.setInterval || setInterval)(() => this.tick(), 900); this.tick(); /*LW326:startorder*/ this.focusTimer = (w.setInterval || setInterval)(() => this.focusScan(), 1000); /*LW326:focuspoll*/ try { this._hookFocusIn(); } catch (e) { } this.diagTimer = (w.setTimeout || setTimeout)(() => { if (!this.mounts.length && !this._suspend && !this._onApp && !this.has()) /*LW326:diagbaked*/
        this.showDiag(); }, 4500); console.log(`${LOG$1} started`); }
    stop() { this.running = false; try { this._dropSpare(); } catch (e) { } try { for (const _d of collectDocs()) _d.getElementById("lw-bg-diag")?.remove(); } catch (e) { } /*LW322:diag*/ const w = (typeof window !== "undefined" ? window : globalThis); if (this.timer) {
        (w.clearInterval || clearInterval)(this.timer);
        this.timer = 0;
    } if (this.diagTimer) {
        (w.clearTimeout || clearTimeout)(this.diagTimer);
        this.diagTimer = 0;
    } for (const m of [...this.mounts])
        this.removeMount(m); this.mounts = []; this.pilled = false; try { for (const o of this.observers) { try { o.disconnect(); } catch { } } } catch { } this.observers = []; this.observed = new WeakSet(); if (this.moTimer) { (w.clearTimeout || clearTimeout)(this.moTimer); this.moTimer = 0; } if (this.focusTimer) { (w.clearInterval || clearInterval)(this.focusTimer); this.focusTimer = 0; } try { if (this._fiDoc && this._fiFn) this._fiDoc.removeEventListener("focusin", this._fiFn, true); } catch (e) { } this._fiDoc = null; try { this._unhideAll(); } catch (e) { } try { this._warmBlobObj = null; this._warmStarted = false; } catch (e) { } console.log(`${LOG$1} stopped`); }
    _unhideAll() { try { for (const d of collectDocs()) { try { d.documentElement.classList.remove("lw-kill-hero"); } catch (e) { } try { d.querySelectorAll(".lw-hero-hide").forEach((el) => { try { el.classList.remove("lw-hero-hide"); } catch (e) { } }); } catch (e) { } } } catch (e) { } }
    _hideAllHeroes() { try { var on = !this._suspend && !!this.mounts.length && this.pgOn(this.focusAppId) && !this.mounts.some(function(x){ return x._revealing; }); for (const d of collectDocs()) { try { d.documentElement.classList.toggle("lw-kill-hero", on); } catch (e) { } } } catch (e) { } }
    removeMount(m) { try { lwLog("unmount "+lwElId(m.el)+" restoreOp="+JSON.stringify(m.prevOpacity)+" inl="+JSON.stringify(m.el.style.opacity)+" connected="+m.el.isConnected); } catch (e) { } try {
        m.ro?.disconnect(); try{ m.attrObs?.disconnect(); }catch(e){}
    }
    catch { } try {
        if (m._oldMedia) { lwRetireMedia(m._oldMedia, m.win); m._oldMedia = null; }
        if (m._fadeT) { try { (m.win.clearTimeout || clearTimeout)(m._fadeT); } catch (e) { } m._fadeT = 0; }
        if (m.kind === "video" && m.media) {
            const v = m.media;
            v.__lwDead = true; /*LW322:dead*/
            v.pause();
            try { const _bu = v.__lwBlob; if (_bu) (m.win.URL || URL).revokeObjectURL(_bu); v.__lwBlob = null; } catch { }
            v.removeAttribute("src");
            v.load();
        }
    }
    catch { } try {
        m.wrap.remove();
    }
    catch { } try {
        m.el.classList.remove(REL, "lw-hero-hide"); /*LW323:vishide*/
        if (m.relEl) m.relEl.classList.remove(REL);
        if (m.fallback) m.el.classList.remove("lw-bg-iso");
    }
    catch { } try {
        m.doc.getElementById("lw-bg-pill")?.remove();
        m.doc.getElementById("lw-bg-diag")?.remove();
    }
    catch { } }
    ensureStyle(d) { var _ex = d.getElementById(STYLE); if (_ex && _ex.textContent !== HOST_CSS) _ex.textContent = HOST_CSS; /*LW326:cssrefresh*/ if (this.styled.has(d) || _ex) {
        this.styled.add(d);
        return;
    } const s = d.createElement("style"); s.id = STYLE; s.textContent = HOST_CSS; d.head.appendChild(s); this.styled.add(d); }
    ensureObservers() { for (const d of collectDocs()) {
        try {
            if (!d || !d.body || this.observed.has(d))
                continue;
            const win = (d.defaultView || window);
            const MO = win.MutationObserver || MutationObserver;
            const obs = new MO(() => this.scheduleRemount());
            obs.observe(d.body, { childList: true, subtree: true });
            this.observed.add(d);
            this.observers.push(obs);
        }
        catch { }
    } }
    scheduleRemount() { if (this.moTimer)
        return; const w = (typeof window !== "undefined" ? window : globalThis); this.moTimer = (w.setTimeout || setTimeout)(() => { this.moTimer = 0; if (!this.running)
        return; const need = this.mounts.length < MAX || this.mounts.some((m) => !m.wrap.isConnected || !m.el.isConnected); if (need)
        this.tick(); else { try { this._rehome(); } catch (e) { } } /*LW324:rehome*/ }, this.mounts.length ? 24 : 250); } /*LW322:mothrottle*/
    _webReveal(m){ try{ var self=this, done=false; m.wrap.style.opacity="0"; m.wrap.style.transition="opacity .3s ease"; var T=(m.win.setTimeout||setTimeout);
        var fin=function(){ if(done) return; done=true; try{ m.wrap.style.opacity="1"; }catch(e){} T(function(){ m._revealing=false; try{ if(m.isImg && m.el.isConnected && self.pgOn(self.focusAppId)) m.el.classList.add("lw-hero-hide"); }catch(e){} try{ self._hideAllHeroes(); }catch(e){} try{ m.wrap.style.removeProperty("transition"); }catch(e){} lwLog("web shown"); },320); };
        try{ m.media.addEventListener("load",function(){ T(fin,200); },{once:true}); }catch(e){} T(fin,3000); lwLog("web loading: game art stays until it paints"); }catch(e){ m._revealing=false; } } /*LW323:webreveal*/
    candidates() { if (!this._candSel) { this._candSel = "img"; var _ri = []; try { _ri = this.candidates(); } catch (e) { } this._candSel = null; if (_ri.length) return _ri; } /*LW323:fastcand*/ if (!this._candSel) { var _tn = Date.now(); if (this._fullAt && _tn - this._fullAt < 2000 && _tn >= this._fullAt) return []; this._fullAt = _tn; } /*LW326:fullthrottle*/ const out = []; var _gpId = null; try { if (this.gamePageOn === true && lwOnAppPage()) _gpId = lwRouteAppId() || (this.focusAppId ? String(this.focusAppId) : null); } catch (e) { } /*LW325:gpsize*/ for (const d of collectDocs()) {
        const win = (d.defaultView || window);
        const vw = win.innerWidth || 1280, vh = win.innerHeight || 800;
        let els;
        try {
            els = d.querySelectorAll(this._candSel || "*");
        }
        catch {
            continue;
        }
        els.forEach((el) => { if (el.classList.contains(WRAP))
            return; const r = el.getBoundingClientRect(); if (r.width < vw * 0.55 || (r.height < vh * 0.5 && !(_gpId && el.tagName === "IMG" && r.height >= vh * 0.25 && parseAppId(el.currentSrc || el.src || "") === _gpId)))
            return; const isImg = el.tagName === "IMG"; let hasBg = false; if (!isImg) {
            try {
                hasBg = ((win.getComputedStyle(el).backgroundImage) || "").includes("url(");
            }
            catch { }
        } if (!isImg && !hasBg)
            return; var _sc = r.width * r.height; if (isImg) { try { var _op = parseFloat(win.getComputedStyle(el).opacity); if (_op < 0.5) _sc *= 0.01; } catch (e) { } try { var _fa = this.focusAppId; if (_fa && parseAppId(el.currentSrc || el.src || "") === String(_fa)) _sc += 1e12; } catch (e) { } } out.push({ el, doc: d, win, isImg, area: r.width * r.height, score: _sc }); });
    } out.sort((a, b) => (b.score || b.area) - (a.score || a.area)); return out; } /*LW323:layer*/
    _sweepForeign() {
        try { for (const d of collectDocs()) { try { d.querySelectorAll("." + WRAP).forEach((w) => { try {
            if (this.mounts.some((m) => m.wrap === w)) return;
            var v = w.querySelector("video"); if (v) { try { v.pause(); } catch (e) { } try { v.removeAttribute("src"); v.load(); } catch (e) { } }
            var f = w.querySelector("iframe"); if (f) { try { f.src = "about:blank"; } catch (e) { } }
            w.remove();
        } catch (e) { } }); } catch (e) { } } } catch (e) { }
    }
    _nudge() {
        // Cold Game Mode entry: Steam sometimes hasn't painted the Home hero yet, so candidates()=0.
        // A synthetic resize makes Steam's gamepad UI re-layout Home and create the real hero,
        // which the normal mount path then catches. Bounded so it never spams resize forever.
        if (this._everHero) return; /*LW326:nudgeonce*/ if (this._nudgeN === undefined) this._nudgeN = 0;
        if (this._nudgeN >= 8) return;
        this._nudgeN++;
        for (const d of collectDocs()) {
            try {
                const w = (d.defaultView || null);
                if (w && w.dispatchEvent) { w.dispatchEvent(w.Event ? new w.Event("resize") : new Event("resize")); }
            } catch (e) { }
        }
    }
    tick() {
        if (!this.running)
            return;
        if (!this.has())
            return;
        this.ensureObservers();
        this.mounts = this.mounts.filter((m) => { if (m.wrap.isConnected && m.el.isConnected)
            return true; try {
            if (m.kind === "video" && m.media && !this._suspend && !this.paused && !m._oldMedia) { var _sm = m.media; try { _sm.remove(); } catch (e) { } m.media = null; this._keepSpare(_sm, m); } /*LW321:spare*/
            this.removeMount(m);
        }
        catch { } return false; });
        if (this._suspend) return;
        const sp = this.pauseInGame && gameRunning();
        if (sp !== this.paused) {
            this.paused = sp;
            for (const m of this.mounts) {
                try {
                    if (m.kind === "video") {
                        const v = m.media;
                        sp ? v.pause() : v.play().catch(() => { });
                    }
                    else {
                        const f = m.media;
                        if (sp) {
                            if (this.p.url) f.src = "about:blank"; else f.srcdoc = "";
                        }
                        else if (this.p.url) {
                            f.src = this.p.url;
                        }
                        else if (this.p.html) {
                            f.srcdoc = this.p.html;
                        }
                    }
                }
                catch { }
            }
        }
        if (sp)
            return;
        for (var _hi = this.mounts.length - 1; _hi >= 0; _hi--) { var _hm = this.mounts[_hi], _hid = false; try { if (_hm.doc.visibilityState !== "hidden" && !_hm._revealing) { var _hr = _hm.el.getBoundingClientRect(); _hid = !(_hr.width > 0 && _hr.height > 0); } } catch (e) { } _hm._hiddenN = _hid ? (_hm._hiddenN || 0) + 1 : 0; if (_hm._hiddenN < 2) continue; lwLog("target hidden -> pick again " + lwElId(_hm.el)); try { if (_hm.kind === "video" && _hm.media && !_hm._oldMedia) { var _hsm = _hm.media; try { _hsm.remove(); } catch (e) { } _hm.media = null; this._keepSpare(_hsm, _hm); } this.removeMount(_hm); } catch (e) { } this.mounts.splice(_hi, 1); this.pilled = false; } /*LW327:hiddentarget*/
        var _gpNow = lwOnAppPage(); if (_gpNow && this.gamePageOn !== true) { if (!this._onApp) { lwLog("game page -> hide"); this._onApp = true; for (var _ai = this.mounts.length - 1; _ai >= 0; _ai--) { var _am = this.mounts[_ai]; try { if (_ai === 0 && _am.kind === "video" && _am.media && !_am._oldMedia) { var _asm = _am.media; try { _asm.remove(); } catch (e) { } _am.media = null; this._keepSpare(_asm, _am, 60000); /*LW324:park*/ } } catch (e) { } try { this.removeMount(_am); } catch (e) { } } this.mounts = []; try { this._unhideAll(); } catch (e) { } } return; } else if (this._onApp) { lwLog(_gpNow ? "game page -> show (setting on)" : "left game page"); this._onApp = false; this._noCandN = 0; } /*LW322:apppage*/ { var _rg = (_gpNow && this.gamePageOn === true) ? (lwRouteAppId() || "") : null; if (_rg !== this._gpStyled) { this._gpStyled = _rg; for (const _sm of this.mounts) { try { this.styleMount(_sm); } catch (e) { } } } } /*LW325:gpgame*/
        if (this.mounts.length === 1 && this.mounts[0].fallback && !this._suspend) { try { var _hc = this.candidates(); if (_hc.length) { var _fm = this.mounts[0]; if (_fm.kind === "video" && _fm.media && !_fm._oldMedia) { var _fsm = _fm.media; try { _fsm.remove(); } catch (e) { } _fm.media = null; this._keepSpare(_fsm, _fm); } this.removeMount(_fm); this.mounts = []; this.pilled = false; } } catch (e) { } } /*LW321:promote*/
        let _cands = [];
        if (this.mounts.length < MAX) {
            _cands = this.candidates();
            for (const c of _cands) {
                if (this.mounts.length >= MAX)
                    break;
                if (this.mounts.some((m) => m.el === c.el))
                    continue;
                this.mountOne(c);
            }
        }
        // Nudge ONLY while there is genuinely no hero to mount onto. Once a hero exists
        // (even if the mount is still loading, e.g. a slow web iframe), STOP nudging so we
        // never keep firing resize at the QAM window during a slow web-wallpaper load.
        if (this.mounts.length) { this._nudgeN = 0; this._noCandN = 0; }
        else if (_cands.length === 0) { try { this._nudge(); } catch (e) { } this._noCandN = (this._noCandN || 0) + 1; if (this._noCandN >= 3 && !this._everHero && !_gpNow) { try { var _fb = this._fallbackTarget(); if (_fb) this.mountOne(_fb); } catch (e) { } } } /*LW321:fallback*/
        try { this._hideAllHeroes(); } catch (e) { }
        { const _want = this.mounts.length >= MAX ? 1500 : 600; if (this.running && this.rate !== _want) { const _w = (typeof window !== "undefined" ? window : globalThis); if (this.timer) (_w.clearInterval || clearInterval)(this.timer); this.rate = _want; this.timer = (_w.setInterval || setInterval)(() => this.tick(), _want); } }
        if (this.mounts.length && this.diagTimer) {
            const w = (typeof window !== "undefined" ? window : globalThis);
            (w.clearTimeout || clearTimeout)(this.diagTimer);
            this.diagTimer = 0;
            try {
                for (const d of collectDocs())
                    d.getElementById("lw-bg-diag")?.remove();
            }
            catch { }
        }
        try{ this.checkFocus(this.mounts[0]); }catch(e){}
        if (this.mounts.length && !this.pilled) {
            this.pilled = true;
            const m = this.mounts[0];
            this.showPill(m.doc, m.win, "▸ Live Wallpaper active (" + this.p.type + ")" + (m.fallback ? " · page" : ""));
        }
    }
    _fallbackTarget() { for (const d of collectDocs()) { try { if (d.visibilityState === "hidden") continue; var w = d.defaultView || window; var vw = w.innerWidth || 0, vh = w.innerHeight || 0; if (vw < 200 || vh < 200) continue; var ae = d.activeElement; if (!ae || ae === d.body || ae === d.documentElement) continue; if (!this._ffid(ae)) continue; var n = ae.parentElement, depth = 1; while (n && n !== d.body && n !== d.documentElement && depth < 40) { var r = n.getBoundingClientRect(); if (r.width >= vw * 0.95 && r.height >= vh * 0.9 && r.top <= vh * 0.05 && r.left <= vw * 0.05) return { el: n, doc: d, win: w, isImg: false, area: r.width * r.height, fallback: true, depth: depth }; n = n.parentElement; depth++; } } catch (e) { } } return null; }
    _keepSpare(media, m, ms) { this._dropSpare(); var self = this; var w = m.win || window; if (ms) { try { media.pause(); } catch (e) { } } this._spare = { media: media, doc: m.doc, win: w, key: this._curKey, t: (w.setTimeout || setTimeout)(function () { self._dropSpare(); }, ms || 4000) }; if (ms) lwLog("parked video (" + Math.round(ms / 1000) + " s)"); } /*LW324:park*/
    _dropSpare() { var s = this._spare; if (!s) return; this._spare = null; try { (s.win.clearTimeout || clearTimeout)(s.t); } catch (e) { } lwRetireMedia(s.media, s.win); }
    _warmup() { try { if (this._warmStarted) return; var p = this.baseP || this.p; if (!p || p.type !== "video") return; var u = p.video || ""; if (u.slice(0, 5) !== "data:" || typeof fetch === "undefined") return; if (u.length > 8000000) return; this._warmStarted = true; var self = this; fetch(u).then(function (r) { return r.blob(); }).then(function (b) { self._warmBlobObj = b; self._warmVideoU = u; }).catch(function () { }); } catch (e) { } }
    _makeMedia(doc, win){
        var media;
        if (this.p.type === "video") {
            var v = doc.createElement("video");
            v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
            v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = "auto";
            { const _u = this.p.video || ""; const _U = (win.URL || URL); if (_u.slice(0, 5) === "data:" && this._warmBlobObj && this._warmVideoU === _u) { try { const _bu = _U.createObjectURL(this._warmBlobObj); v.__lwBlob = _bu; v.src = _bu; try { v.load(); } catch { } try { v.play().catch(() => { }); } catch { } } catch (e) { v.src = _u; } } else if (_u.slice(0, 5) === "data:" && win.fetch) { win.fetch(_u).then((r) => r.blob()).then((b) => { if (v.__lwDead) return; /*LW322:dead*/ try { const _bu = _U.createObjectURL(b); v.__lwBlob = _bu; v.src = _bu; if (!this.paused) { try { v.play().catch(() => { }); } catch { } } } catch (e) { v.src = _u; } }).catch(() => { v.src = _u; }); } else { v.src = _u; } }
            media = v;
        } else {
            var f = doc.createElement("iframe");
            f.scrolling = "no"; f.setAttribute("frameborder", "0");
            if (!this.p.url && this.p.html) f.setAttribute("sandbox", "allow-scripts"); /*LW321:sandbox*/
            if (this.p.url) f.src = this.p.url; else if (this.p.html) f.srcdoc = this.p.html;
            media = f;
        }
        return media;
    }
    _swapMedia(want){
        try {
            var self = this; var type = want.type;
            this.p = want;
            for (var i = 0; i < this.mounts.length; i++) {
                (function(m){
                    try {
                        if (m._oldMedia) { lwRetireMedia(m._oldMedia, m.win); m._oldMedia = null; }
                        try { var _kids = Array.prototype.slice.call(m.wrap.children); for (var _k = 0; _k < _kids.length; _k++) { if (_kids[_k] !== m.media && _kids[_k] !== m.dim) lwRetireMedia(_kids[_k], m.win); } } catch (e) { } /*LW321:orphans*/
                        if (m._fadeT) { try { (m.win.clearTimeout || clearTimeout)(m._fadeT); } catch (e) { } m._fadeT = 0; }
                        var old = m.media;
                        var nu = self._makeMedia(m.doc, m.win);
                        nu.style.position = "absolute"; nu.style.inset = "0"; nu.style.opacity = "0"; nu.style.transition = "opacity .32s ease";
                        if (m.dim && m.dim.parentNode === m.wrap) { m.wrap.insertBefore(nu, m.dim); } else { m.wrap.appendChild(nu); }
                        m.media = nu; m.kind = type; m._oldMedia = old;
                        try { self.styleMount(m); } catch (e) { }
                        var revealed = false;
                        var reveal = function(){ if (revealed) return; revealed = true;
                            try { nu.style.opacity = "1"; } catch (e) { }
                            m._fadeT = (m.win.setTimeout || setTimeout)(function(){
                                try { if (old) lwRetireMedia(old, m.win); } catch (e) { }
                                if (m._oldMedia === old) m._oldMedia = null; m._fadeT = 0; try { self._rehome(); } catch (e) { } /*LW324:rehome*/
                            }, 360);
                        };
                        if (self.paused) { try { if (type === "video") { nu.autoplay = false; nu.pause(); } else if (want.url) { nu.src = "about:blank"; } else { nu.srcdoc = ""; } } catch (e) { } reveal(); } /*LW321:pauseswap*/
                        else if (type === "video") { nu.addEventListener("playing", reveal, { once: true }); nu.addEventListener("loadeddata", reveal, { once: true }); try { if (nu.play) nu.play().catch(function(){}); } catch (e) { } }
                        else { nu.addEventListener("load", function(){ (m.win.setTimeout || setTimeout)(reveal, 200); }, { once: true }); } /*LW323:webreveal*/
                        (m.win.setTimeout || setTimeout)(reveal, 1000);
                    } catch (e) { }
                })(this.mounts[i]);
            }
        } catch (e) { try { this.setPayload(want); if (this.running) this.tick(); } catch (e2) { } }
    }


    mountOne(c) {
        const { el, doc, win, isImg } = c; const fallback = !!c.fallback;
        try {
            this.ensureStyle(doc);
            let cs;
            try {
                cs = win.getComputedStyle(el);
            }
            catch { }
            const wrap = doc.createElement("div");
            wrap.className = WRAP;
            let media = null; const _sp = this._spare;
            if (_sp && _sp.media && _sp.doc === doc && _sp.key === this._curKey && this.p.type === "video") { media = _sp.media; this._spare = null; try { (win.clearTimeout || clearTimeout)(_sp.t); } catch (e) { } } else { this._dropSpare(); media = this._makeMedia(doc, win); }
            const dim = doc.createElement("div");
            dim.className = "lw-bg-dim";
            wrap.appendChild(media);
            wrap.appendChild(dim);
            let prevOpacity = "";
            if (isImg) {
                const parent = el.parentElement;
                if (!parent)
                    return;
                let pcs;
                try {
                    pcs = win.getComputedStyle(parent);
                }
                catch { }
                if (pcs && pcs.position === "static") {
                    parent.classList.add(REL); var _relEl = parent; }
                wrap.style.left = el.offsetLeft + "px";
                wrap.style.top = el.offsetTop + "px";
                wrap.style.width = el.offsetWidth + "px";
                wrap.style.height = el.offsetHeight + "px";
                el.insertAdjacentElement("afterend", wrap);
                prevOpacity = el.style.opacity;
                if (this.p.type !== "web" || this.paused) el.classList.add("lw-hero-hide"); /*LW323:vishide+webreveal*/
            }
            else if (fallback) {
                if (cs && cs.position === "static")
                    el.classList.add(REL);
                el.classList.add("lw-bg-iso");
                wrap.style.inset = "0";
                wrap.style.width = "100%";
                wrap.style.height = Math.round(win.innerHeight || 800) + "px";
                wrap.style.setProperty("bottom", "auto", "important");
                wrap.style.setProperty("z-index", "-1", "important");
                el.insertBefore(wrap, el.firstChild);
            }
            else {
                if (cs && cs.position === "static")
                    el.classList.add(REL);
                wrap.style.inset = "0";
                wrap.style.width = "100%";
                wrap.style.height = "100%";
                el.appendChild(wrap);
            }
            if (!fallback) this._everHero = true;
            lwLog("mount "+(isImg?"img ":"box ")+lwElId(el)+" prevOp="+JSON.stringify(prevOpacity)+" "+this.p.type+(fallback?" FALLBACK":"")); const m = { fallback: fallback, el, wrap, media, dim, kind: this.p.type, isImg, prevOpacity, win, doc, relEl: (typeof _relEl !== "undefined" ? _relEl : null) }; if (this.p.type === "web" && !this.paused) m._revealing = true; /*LW323:webreveal*/
            try{ var _self=this; m.attrObs=new (win.MutationObserver||MutationObserver)(function(){ try{ _self.checkFocus(m); }catch(e){} }); m.attrObs.observe(el,{attributes:true,attributeFilter:["src","srcset"]}); }catch(e){}
            try{ this.checkFocus(m); }catch(e){}
            this.styleMount(m);
            if (m._revealing) this._webReveal(m); /*LW323:webreveal*/
            if (this.p.type === "video") {
                try {
                    media.play().catch(() => { });
                }
                catch { }
            }
            let ro;
            try {
                const RO = win.ResizeObserver || ResizeObserver;
                ro = new RO(() => { try {
                    if (isImg) {
                        wrap.style.left = el.offsetLeft + "px";
                        wrap.style.top = el.offsetTop + "px";
                        wrap.style.width = el.offsetWidth + "px";
                        wrap.style.height = el.offsetHeight + "px";
                    }
                }
                catch { } });
                ro.observe(isImg ? (el.parentElement || el) : el);
            }
            catch { }
            m.ro = ro;
            this.mounts.push(m);
            console.log(`${LOG$1} mounted (${isImg ? "img" : "bg"}) ${this.p.type}`, el);
        }
        catch (e) {
            console.error(`${LOG$1} mountOne failed`, e);
        }
    }
    showDiag() { try {
        const docs = collectDocs();
        let vd = document;
        try {
            const mw = DFL.Router?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow;
            if (mw?.document)
                vd = mw.document;
        }
        catch { }
        const id = "lw-bg-diag";
        vd.getElementById(id)?.remove();
        const el = vd.createElement("div");
        el.id = id;
        el.textContent = "LIVE-BG: 0 layers mounted. docs=" + docs.length + " type=" + (this.p.type || "?") + " baked=" + (this.has() ? "yes" : "NO — bake a wallpaper in Decky.wall") + "\n-> photo this";
        el.style.cssText = "position:fixed;top:8px;left:8px;z-index:2147483647;pointer-events:none;white-space:pre;font:12px/1.3 monospace;color:#cfd8e3;background:rgba(0,0,0,0.85);padding:8px 10px;border:1px solid #cfd8e3;border-radius:6px;";
        vd.body.appendChild(el);
    }
    catch { } }
    pgOn(appid){ if(this.perGameOff) return true; if(!this.pg){ this.pg=pgLoad(); } var a=appid?this.pg[appid]:undefined; if(a===0||a==="off") return false; if(this.defOff) return !!(a && a!=="default"); return true; } /*LW322:allgames*/
    libItemUrl(file){ return "http://localhost:1337/plugins/"+encodeURIComponent("Live Wallpaper")+"/dist/"+file; }
    _libPayloadById(id){ if(!id||id==="default"||id==="baked") return this._bakedP; if(id==="off") return null; if(id==="test") return {type:"video", video:LW_TEST_URL, title:"Test clip"}; for(var i=0;i<this.lib.length;i++){ if(this.lib[i].id===id){ var it=this.lib[i]; if((it.type||"video")==="web") return {type:"web", url:this.libItemUrl(it.file), title:it.name}; return {type:"video", video:this.libItemUrl(it.file), title:it.name}; } } return this._bakedP; }
    _applyHomeDefault(){ try{ var id=((this._homeDefId!=null)?this._homeDefId:defLoad()); this.baseP = id ? (this._libPayloadById(id)||this._bakedP) : this._bakedP; this.p = this.baseP; this._curKey = lwKeyOf(this.p); }catch(e){ this.baseP=this._bakedP; } }
    setDefault(id){ try{ if(id==="off") return; if(!_lwHydrated) _lwDefPre=(id==="default"||id==="baked")?"":id; /*LW326:preedits*/ if(id==="default"||id==="baked"){ this._homeDefId=""; defSave(""); this.baseP=this._bakedP; } else { this._homeDefId=id; defSave(id); this.baseP=this._libPayloadById(id)||this._bakedP; } this.p=this.baseP; this._curKey=null; this.applyForFocus(); }catch(e){} }
    libPayload(appid){ if(this.perGameOff) return this.baseP; /*LW321:global*/ if(!this.pg){ this.pg=pgLoad(); } var a=this.pg[appid]; if(a===0||a==="off") return null; if(a && a!=="default"){ if(a==="home") return this.baseP; if(a==="test") return {type:"video", video:LW_TEST_URL, title:"Test clip"}; for(var i=0;i<this.lib.length;i++){ if(this.lib[i].id===a){ var it=this.lib[i]; if((it.type||"video")==="web") return {type:"web", url:this.libItemUrl(it.file), title:it.name}; return {type:"video", video:this.libItemUrl(it.file), title:it.name}; } } } return this.defOff ? null : this.baseP; } /*LW322:allgames*/
    applyForFocus(){ try{ var want=this.libPayload(this.focusAppId); lwLog("apply focus="+this.focusAppId+" pick="+JSON.stringify(this.pg&&this.focusAppId?this.pg[this.focusAppId]:undefined)+" -> "+(want?String(lwKeyOf(want)).slice(0,70):"OFF (game art)")+" mounts="+this.mounts.length); if(!want){ try{ var _m0=this.mounts[0]; this._probePrev=_m0?("prev="+JSON.stringify(_m0.prevOpacity)+" inl="+JSON.stringify(_m0.el.style.opacity)+" el="+(parseAppId(_m0.el.currentSrc||_m0.el.src||"")||"?")):"nomount"; var _ps=this; }catch(e){} /*LW323:artprobe*/ try{ var _pm=this.mounts[0]; if(_pm && _pm.kind==="video" && _pm.media && !_pm._oldMedia && !this.paused){ var _pv=_pm.media; try{ _pv.remove(); }catch(e){} _pm.media=null; this._keepSpare(_pv,_pm,60000); } }catch(e){} /*LW324:park*/ this._curKey="OFF"; this._suspend=true; for(var i=this.mounts.length-1;i>=0;i--){ try{ this.removeMount(this.mounts[i]); }catch(e){} } this.mounts=[]; try{ this._unhideAll(); }catch(e){} try{ for(const _d of collectDocs()) _d.getElementById("lw-bg-diag")?.remove(); }catch(e){} return; } this._suspend=false; var key=lwKeyOf(want); if(key!==this._curKey){ this._curKey=key; if(this.mounts.length && this.running){ this._swapMedia(want); } else { this.setPayload(want); if(this.running) this.tick(); } } else { this.p=want; /*LW322:psync*/ if(!this.mounts.length && this.running){ this.tick(); } for(var j=0;j<this.mounts.length;j++){ var mm=this.mounts[j]; try{ mm.wrap.style.removeProperty("display"); if(mm.isImg && !mm._revealing) mm.el.classList.add("lw-hero-hide"); }catch(e){} } } }catch(e){} }
    resetAssign(){ this.pg={}; if(!_lwHydrated) _lwPgPre={__reset:true}; /*LW326:preedits*/ try{ pgSave(this.pg); /*LW321:resetsave*/ }catch(e){} this._curKey=null; this._suspend=false; try{ this.applyForFocus(); }catch(e){} }
    setAssign(val){ if(!this.pg){ this.pg=pgLoad(); } if(this.focusAppId){ if(val==="default"){ delete this.pg[this.focusAppId]; } else if(val==="off"){ this.pg[this.focusAppId]=0; } else { this.pg[this.focusAppId]=val; } if(!_lwHydrated){ _lwPgPre=_lwPgPre||{}; _lwPgPre[this.focusAppId]=(val==="default")?null:this.pg[this.focusAppId]; } /*LW326:preedits*/ pgSave(this.pg); } this._curKey=null; try{ this.applyForFocus(); }catch(e){} }
    applyPerGame(m){ try{ if(!m) return; var on=this.pgOn(this.focusAppId); if(on){ m.wrap.style.removeProperty("display"); if(m.isImg && !m._revealing) m.el.classList.add("lw-hero-hide"); } else { m.wrap.style.setProperty("display","none","important"); if(m.isImg){ m.el.classList.remove("lw-hero-hide"); } try{ this._unhideAll(); }catch(e){} } }catch(e){} }
    setFocusOnOff(on){ if(!this.pg){ this.pg=pgLoad(); } if(this.focusAppId){ if(on){ delete this.pg[this.focusAppId]; } else { this.pg[this.focusAppId]=0; } pgSave(this.pg); } for(var i=0;i<this.mounts.length;i++){ this.applyPerGame(this.mounts[i]); } }
    checkFocus(m0){ try{ if(!m0) m0=this.mounts[0]; if(m0) this.applyPerGame(m0); }catch(e){} }
    _setFocus(id, win){ if(!id||id===this.focusAppId) return; this.focusAppId=id; this._lwFocusKey=id; this.focusName=appName(id,win); try{ this.applyPerGame(this.mounts[0]); }catch(e){} try{ var m0=this.mounts[0]; if(m0) this.showPill(m0.doc,m0.win,"Decky.wall \u2192 "+(this.focusName?this.focusName+"  ":"")+"appID "+id+"  \u2022 wallpaper "+(this.pgOn(id)?"ON":"OFF")); }catch(e){} }
    _ffid(el){ try{ for(var k in el){ if(k.indexOf("__reactProps$")===0){ var pp=el[k]; if(pp){ if(pp.appid!=null) return String(pp.appid); if(pp.app&&pp.app.appid!=null) return String(pp.app.appid); } } } }catch(e){} try{ var fk=null; for(var k2 in el){ if(k2.indexOf("__reactFiber$")===0){ fk=k2; break; } } var f=fk?el[fk]:null,h=0; while(f&&h<60){ var p=f.memoizedProps; if(p){ if(p.appid!=null) return String(p.appid); if(p.app&&p.app.appid!=null) return String(p.app.appid); if(p.overview&&p.overview.appid!=null) return String(p.overview.appid); } f=f.return; h++; } }catch(e){} return null; }
    _fimg(el){ try{ var node=el,up=0; while(node&&up<8){ try{ var im=node.querySelector?node.querySelector("img"):null; if(im){ var id=parseAppId(im.currentSrc||im.src||""); if(id) return id; } }catch(e){} try{ var w=(node.ownerDocument&&node.ownerDocument.defaultView)||window; var bg=w.getComputedStyle(node).backgroundImage||""; var id2=parseAppId(bg); if(id2) return id2; }catch(e){} node=node.parentElement; up++; } }catch(e){} return null; }
    _focusCommit(id,win,src){ if(!id) return; if(id===this.focusAppId){ this._focusSrc=src; return; } this.focusAppId=id; this._lwFocusKey=id; this.focusName=appName(id,win); this._focusSrc=src; lwLog("focus "+id+" ("+(this.focusName||"")+") via "+src); try{ var _rh=this; (window.setTimeout||setTimeout)(function(){ try{ _rh._rehome(); }catch(e){} },0); }catch(e){} /*LW324:rehome*/ try{ this.applyForFocus(); }catch(e){} try{ var m0=this.mounts[0]; if(m0) this.showPill(m0.doc,m0.win,"Decky.wall \u2192 "+(this.focusName?this.focusName+"  ":"")+"appID "+id+" ["+src+"]  \u2022 wp "+(this.pgOn(id)?"ON":"OFF")); }catch(e){} }
    _rehome(){ try{ if(this._suspend||!this.running||this.paused||this.mounts.length!==1) return; var m=this.mounts[0]; if(!m.isImg||m.fallback||m._oldMedia||m._revealing||m.kind!=="video"||!m.media) return; var fa=this.focusAppId; if(!fa) return; if(parseAppId(m.el.currentSrc||m.el.src||"")===String(fa)) return;
        var cs=[]; if(/^\d+$/.test(String(fa))){ var _rs=this._candSel; this._candSel='img[src*="'+fa+'"]'; try{ cs=this.candidates(); }catch(e){} this._candSel=_rs; } /*LW326:rehomeq*/ var c=null; for(var i=0;i<cs.length;i++){ var x=cs[i]; if(x.isImg && x.el!==m.el && parseAppId(x.el.currentSrc||x.el.src||"")===String(fa)){ c=x; break; } } if(!c) return;
        var v=m.media; try{ v.remove(); }catch(e){} m.media=null; this._keepSpare(v,m); this.removeMount(m); this.mounts=[]; this.mountOne(c); try{ this._hideAllHeroes(); }catch(e){} lwLog("rehome -> "+fa+(this.mounts[0]&&this.mounts[0].media===v?" (same video)":" (NEW video)")); }catch(e){} } /*LW324:rehome*/
    _hookFocusIn(){ try{ var md=DFL.Router?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow?.document||null; if(!md||this._fiDoc===md) return; if(this._fiDoc&&this._fiFn){ try{ this._fiDoc.removeEventListener("focusin",this._fiFn,true); }catch(e){} } var self=this, mw=md.defaultView||window, pend=false; this._fiFn=function(){ if(pend) return; pend=true; (mw.requestAnimationFrame||setTimeout)(function(){ pend=false; try{ self.focusScan(); }catch(e){} }); }; md.addEventListener("focusin",this._fiFn,true); this._fiDoc=md; lwLog("focus: listening to Steam focus moves"); }catch(e){} } /*LW324:focusin*/
    focusScan(){ try{ this._hookFocusIn(); }catch(e){} /*LW326:rehook*/ if(!this.running||this.paused||this.perGameOff||!this.has()) return; /*LW321:scangate*/ try{ var docs=collectDocs(); var _md=null; try{ _md=DFL.Router?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow?.document||null; }catch(e){} if(_md){ var _hf=null; try{ _hf=_md.hasFocus?!!_md.hasFocus():null; }catch(e){} if(_hf===true) this._mdSeenFocus=true; if(_hf===false&&this._mdSeenFocus){ if(!this._qamHold) lwLog("QAM open: focus frozen"); this._qamHold=true; return; } if(this._qamHold) lwLog("QAM closed"); this._qamHold=false; var _mw=_md.defaultView; var _own=docs.filter(function(x){ try{ return x===_md||(!!_mw&&!!x.defaultView&&x.defaultView.top===_mw); }catch(e){ return false; } }); if(_own.length) docs=_own; } /*LW323:qamfreeze*/ for(var i=0;i<docs.length;i++){ var d=docs[i]; var win=(d.defaultView||window); var ae=null; try{ ae=d.activeElement; }catch(e){ continue; } if(!ae||ae===d.body||ae===d.documentElement) continue; var id=this._ffid(ae); if(!id) id=this._fimg(ae); if(id){ this._focusOk=true; this._focusCommit(id,win,"focus"); return; } } if(this._focusOk) return; var areas={},bestId=null,bestA=0,bw=null; for(var j=0;j<docs.length;j++){ var d2=docs[j]; var win2=(d2.defaultView||window); var imgs; try{ imgs=d2.querySelectorAll("img"); }catch(e){ continue; } for(var k=0;k<imgs.length;k++){ var el=imgs[k]; var ssrc=el.currentSrc||el.src||""; var id3=parseAppId(ssrc); if(!id3) continue; var r=el.getBoundingClientRect(); var a=r.width*r.height; if(a<=0) continue; if(a>(areas[id3]||0)) areas[id3]=a; if(a>bestA){ bestA=a; bestId=id3; bw=win2; } } } if(!bestId) return; var keep=this.focusAppId&&areas[this.focusAppId]&&areas[this.focusAppId]>=bestA*0.5; var target=keep?this.focusAppId:bestId; if(target===this.focusAppId) return; if(target===this._lwCand){ this._lwCandN=(this._lwCandN||0)+1; } else { this._lwCand=target; this._lwCandN=1; this._lwCandW=bw; } if(this._lwCandN>=2){ var t=this._lwCand,w=this._lwCandW||bw; this._lwCand=null; this._lwCandN=0; this._focusCommit(t,w,"bg"); } }catch(e){} }
    _artProbe(tag){ try{ var md=null; try{ md=DFL.Router?.WindowStore?.GamepadUIMainWindowInstance?.BrowserWindow?.document||null; }catch(e){} var docs=collectDocs(); var d0=md||docs[0]; var out=[];
        for(var i=0;i<docs.length;i++){ var d=docs[i], w=d.defaultView||window, ims; try{ ims=d.querySelectorAll("img"); }catch(e){ continue; }
          for(var k=0;k<ims.length;k++){ var im=ims[k], s=im.currentSrc||im.src||""; if(!/hero/i.test(s)) continue; var r=im.getBoundingClientRect(); if(r.width<200) continue; var cs=w.getComputedStyle(im);
            var anc=""; var p=im.parentElement, lv=1; while(p&&lv<=5){ try{ var pc=w.getComputedStyle(p); if(parseFloat(pc.opacity)<0.05||pc.visibility==="hidden"||pc.display==="none") anc+=" P"+lv+"("+pc.opacity+"/"+pc.visibility+")"; }catch(e){} p=p.parentElement; lv++; }
            out.push((parseAppId(s)||"?")+" op"+cs.opacity+(im.style.opacity!==""?" inl"+im.style.opacity:"")+(im.complete&&im.naturalWidth?" ld":" NOTLOADED")+(im.classList.contains("lw-hero-hide")?" HIDECLS":"")+" "+Math.round(r.left)+","+Math.round(r.top)+" "+Math.round(r.width)+"x"+Math.round(r.height)+anc); } }
        var kill=0; try{ for(var j=0;j<docs.length;j++){ if(docs[j].documentElement.classList.contains("lw-kill-hero")) kill++; } }catch(e){}
        var wr=0; try{ for(var j2=0;j2<docs.length;j2++){ wr+=docs[j2].querySelectorAll(".lw-bg-wrap").length; } }catch(e){}
        var txt="ART@"+tag+" focus "+this.focusAppId+" kill"+kill+" wraps"+wr+" "+(this._probePrev||"")+" || "+(out.length?out.slice(0,4).join(" || "):"NO HERO IMG");
        lwLog(txt); var pe=d0.getElementById("lw-bg-pill"); if(pe){ pe.style.whiteSpace="normal"; pe.style.maxWidth="92vw"; pe.style.font="12px monospace"; } }catch(e){} } /*LW323:artprobe*/
    showPill(d, win, text) { if (this._noPill) return; try {
        const id = "lw-bg-pill";
        d.getElementById(id)?.remove();
        const el = d.createElement("div");
        el.id = id;
        el.textContent = text;
        el.style.cssText = "position:fixed;top:10px;left:10px;z-index:2147483647;pointer-events:none;font:10px monospace;color:#ffffff;background:rgba(0,0,0,0.8);padding:6px 12px;border:1px solid #ffffff;border-radius:3px;opacity:1;white-space:nowrap;";
        d.body.appendChild(el);
    }
    catch { } }
}

const LOG = "[LIVE-BG]";
// Decky.wall fills two tokens: HEAD = base64(JSON {type,title}) (tiny), MEDIA = the
// heavy payload (video: raw data-URI; web: base64 of the self-contained html).
// Two tokens avoids re-encoding the whole video (halves peak memory during baking).
const HEAD_B64 = "__LW_HEAD__";
const MEDIA = "__LW_MEDIA__";
function b64bytes(b) { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++)
    u[i] = s.charCodeAt(i); return u; }
function loadPayload() {
    try {
        const h = JSON.parse(new TextDecoder().decode(b64bytes(HEAD_B64))); // throws if unbaked
        if (h.type === "video")
            return { type: "video", video: MEDIA, title: h.title };
        if (h.type === "web")
            return h.mode === "serve" ? { type: "web", url: MEDIA, title: h.title } : { type: "web", html: new TextDecoder().decode(b64bytes(MEDIA)), title: h.title };
        return { type: "" };
    }
    catch (e) {
        return { type: "" };
    }
}
const PAYLOAD = loadPayload();
const KEY = "live-wallpaper.settings.v2";
const DEFAULTS = { enabled: true, pauseInGame: true, showPill: false, perGame: true, allGames: true, fit: "cover", dim: 0, bright: 100, zoom: 100, offx: 0, offy: 0, gpY: 50 };
function load() { try {
    const r = localStorage.getItem(KEY);
    if (r)
        return { ...DEFAULTS, ...JSON.parse(r) };
}
catch { } return { ...DEFAULTS }; }
function save(s) { try {
    localStorage.setItem(KEY, JSON.stringify(s));
}
catch { } lwBEPersist(); }
function toCfg(s) { return { dim: s.dim, bright: s.bright, fit: s.fit, zoom: s.zoom, offx: s.offx, offy: s.offy, gpY: s.gpY, gpPg: s.gpPg }; }
var _lwSaveT = 0; var _lwHydrated = false;
function lwBECall(m, a){ try { if (typeof api !== "undefined" && api && api.call) return (typeof a === "undefined") ? api.call(m) : api.call(m, a); } catch (e) { } return Promise.reject("noapi"); }
function lwBEBlob(){ try { var pg = {}; try { pg = (injector && injector.pg) ? injector.pg : pgLoad(); } catch (e) { } var def = ""; try { def = (injector && injector._homeDefId != null) ? injector._homeDefId : defLoad(); } catch (e) { } return JSON.stringify({ ver: 1, settings: settings, pg: pg, def: def }); } catch (e) { return "{}"; } }
function lwBEPersistNow(){ if (!_lwHydrated) return; try { lwBECall("settings_save", lwBEBlob()).then(function(){}).catch(function(){}); } catch (e) { } }
function lwBEPersist(){ try { var w = (typeof window !== "undefined" ? window : globalThis); if (_lwSaveT) (w.clearTimeout || clearTimeout)(_lwSaveT); _lwSaveT = (w.setTimeout || setTimeout)(function(){ _lwSaveT = 0; lwBEPersistNow(); }, 300); } catch (e) { lwBEPersistNow(); } }
function lwCleanSettings(o){ var r = {}; if (!o || typeof o !== "object") return r; ["enabled","pauseInGame","showPill","perGame","allGames","gamePage"].forEach(function(k){ if (typeof o[k] === "boolean") r[k] = o[k]; }); ["dim","bright","zoom","offx","offy","gpY"].forEach(function(k){ var n = Number(o[k]); if (o[k] !== null && o[k] !== "" && isFinite(n)) r[k] = n; }); if (o.gpPg && typeof o.gpPg === "object") { var _g = {}; for (var _k in o.gpPg) { var _n = Number(o.gpPg[_k]); if (/^\d+$/.test(_k) && o.gpPg[_k] !== null && o.gpPg[_k] !== "" && isFinite(_n)) _g[_k] = Math.max(0, Math.min(100, _n)); } r.gpPg = _g; } /*LW325:gpgame*/ if (o.fit === "cover" || o.fit === "contain") r.fit = o.fit; return r; } /*LW321:clean*/
function lwCleanPg(o){ var r = {}; if (!o || typeof o !== "object") return r; for (var k in o) { var v = o[k]; if (v === 0 || (typeof v === "string" && v)) r[k] = v; } return r; }
var _lwPanelSet = null; var _lwPre = {};
function lwBEApply(js){ try { var _G2 = (typeof globalThis !== "undefined" ? globalThis : window); if (_G2.__LW_INJECTOR && _G2.__LW_INJECTOR !== injector) return; /*LW321:stale*/ var d = (typeof js === "string") ? JSON.parse(js || "{}") : (js || {}); if (!d || typeof d !== "object") return;
  try { if (d.settings && typeof d.settings === "object") { settings = Object.assign({}, settings, lwCleanSettings(d.settings), _lwPre); if (injector) { injector.setConfig(toCfg(settings)); injector.setPauseInGame(settings.pauseInGame); injector.setShowPill(settings.showPill); try { injector.setPerGame(settings.perGame !== false); injector.setAllGames(settings.allGames !== false); injector.gamePageOn = (settings.gamePage === true); /*LW325:gamepage*/ } catch (e3) { } if (settings.enabled === false) { injector.stop(); } else if (!injector.running) { injector.start(); } } } } catch (e) { }
  try { if (d.pg && typeof d.pg === "object" && injector) { injector.pg = lwCleanPg(d.pg); } if (_lwPgPre && injector) { if (_lwPgPre.__reset) injector.pg = {}; for (var _pk2 in _lwPgPre) { if (_pk2 === "__reset") continue; if (_lwPgPre[_pk2] === null) delete injector.pg[_pk2]; else injector.pg[_pk2] = _lwPgPre[_pk2]; } try { localStorage.setItem(PG_KEY, JSON.stringify(injector.pg)); } catch (e3) { } } /*LW326:preedits*/ } catch (e) { }
  try { if (injector) { var _pk = injector._curKey; var _dv = (_lwDefPre !== undefined) ? _lwDefPre : (typeof d.def === "string" ? d.def : ""); /*LW326:preedits*/ injector._homeDefId = _dv; try { if (_dv) localStorage.setItem(DEF_KEY, _dv); else localStorage.removeItem(DEF_KEY); } catch (e2) { } if (injector._applyHomeDefault) injector._applyHomeDefault(); injector._curKey = _pk; } } catch (e) { }
  try { if (injector && injector.running) { injector.applyForFocus(); } } catch (e) { } /*LW321:noforce*/
  try { if (_lwPanelSet) _lwPanelSet({ ...settings }); } catch (e) { } /*LW321:panelsync*/
} catch (e) { } }
let settings = load();
let injector;
// Singleton handoff: a re-bake reloads this module in Steam's shared JS context, but the
// PREVIOUS injector's timers + injected <video>/iframe can outlive it (onDismount may not
// fire on reload). Kill the old instance BEFORE creating a new one so heavy videos don't stack
// up across re-bakes and OOM the renderer (which takes Decky down).
try { var _G = (typeof globalThis !== "undefined" ? globalThis : window); if (_G.__LW_INJECTOR && _G.__LW_INJECTOR !== injector) { try { _G.__LW_INJECTOR.stop(); } catch (e) { } _G.__LW_INJECTOR = null; } } catch (e) { }
try {
    injector = new LiveInjector(PAYLOAD, settings.pauseInGame, toCfg(settings));
try { injector.setShowPill(settings.showPill); } catch (e) { }
try { injector.setPerGame(settings.perGame !== false); injector.setAllGames(settings.allGames !== false); injector.gamePageOn = (settings.gamePage === true); /*LW325:gamepage*/ } catch (e) { }
    if (settings.enabled)
        injector.start();
}
catch (e) {
    console.error(LOG, "init failed", e);
    injector = injector ?? new LiveInjector(PAYLOAD, settings.pauseInGame, toCfg(settings));
}
try { (typeof globalThis !== "undefined" ? globalThis : window).__LW_INJECTOR = injector; } catch (e) { }
// Hydrate from the backend. Saving stays BLOCKED until a load really succeeds, so a backend
// that is slow/missing at boot can never overwrite settings.json with empty defaults.
var _lwHydTries = 0;
function lwHydrate(){ if (_lwHydrated) return; _lwHydTries++; var done = false; var w = (typeof window !== "undefined" ? window : globalThis);
  var retry = function(){ (w.setTimeout || setTimeout)(lwHydrate, Math.min(1500 * _lwHydTries, 15000)); /*LW322:hydretry*/ };
  var to = (w.setTimeout || setTimeout)(function(){ if (done) return; done = true; retry(); }, 5000);
  try { lwBECall("settings_load").then(function(js){ if (_lwHydrated) return; var late = done; done = true; try { (w.clearTimeout || clearTimeout)(to); } catch (e) { } if (js === null || typeof js === "undefined" || js === false) { if (!late) retry(); return; } try { if (typeof js === "string") { try { JSON.parse(js || "{}"); } catch (e1) { console.warn("[LIVE-BG] settings.json unreadable - not overwriting it"); return; } } /*LW322:badjson*/ lwBEApply(js); } catch (e2) { } _lwHydrated = true; var _hadPre = false; for (var _k in _lwPre) { _hadPre = true; break; } _lwPre = {}; var _hadEd = (!!_lwPgPre || _lwDefPre !== undefined); _lwPgPre = null; _lwDefPre = undefined; if (_hadPre || _hadEd) lwBEPersistNow(); }).catch(function(){ if (done) return; done = true; try { (w.clearTimeout || clearTimeout)(to); } catch (e) { } retry(); }); } catch (e) { done = true; retry(); }
} /*LW321:hydrate*/
lwHydrate();
function apply(next) { settings = { ...settings, ...next }; if (!_lwHydrated) { try { Object.assign(_lwPre, next); } catch (e) { } } save(settings); try {
    injector.setPauseInGame(settings.pauseInGame);
    try { injector.setPerGame(settings.perGame !== false); injector.setAllGames(settings.allGames !== false); injector.gamePageOn = (settings.gamePage === true); /*LW325:gamepage*/ } catch (e) { }
    injector.setShowPill(settings.showPill);
    injector.setConfig(toCfg(settings));
    if (settings.enabled)
        injector.start();
    else
        injector.stop();
}
catch (e) {
    console.error(LOG, "apply failed", e);
} }
function lwThumb(it){ var name=(it&&(it.name||it.id))||"?"; var h=0; for(var i=0;i<name.length;i++){ h=(h*31+name.charCodeAt(i))>>>0; } var c1="hsl("+(h%360)+",55%,45%)", c2="hsl("+((h*13)%360)+",55%,30%)"; var svg='<svg xmlns="http://www.w3.org/2000/svg" width="144" height="80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+c1+'"/><stop offset="1" stop-color="'+c2+'"/></linearGradient></defs><rect width="144" height="80" fill="url(#g)"/></svg>'; return "data:image/svg+xml,"+encodeURIComponent(svg); }
function lwExportLog(){ var I=injector||{}; var h=["Decky.wall debug log \u2014 engine v3.2.7","time "+new Date().toString(),"settings "+JSON.stringify(settings),"per-game "+JSON.stringify(I.pg||{}),"library "+((I.lib&&I.lib.map(function(x){return x.id+":"+x.type;}).join(","))||"-"),"routes "+lwRoutePaths().join(" "),"state focus="+I.focusAppId+" ("+(I.focusName||"")+") src="+I._focusSrc+" suspend="+I._suspend+" onApp="+I._onApp+" paused="+I.paused+" qamHold="+I._qamHold+" mounts="+(I.mounts?I.mounts.length:0),"payload "+(I.p?String(lwKeyOf(I.p)).slice(0,100):"-")]; try{ I._artProbe("export"); }catch(e){} return lwBECall("log_save", h.concat(["---- events (newest last) ----"]).concat(_lwLog).join("\n")); } /*LW323:log*/
function Content() {
    const [s, setS] = SP_REACT.useState(settings);
    SP_REACT.useEffect(function () { _lwPanelSet = setS; setS({ ...settings }); return function () { if (_lwPanelSet === setS) _lwPanelSet = null; }; }, []);
    const [defMode, setDefMode] = SP_REACT.useState(false); const [logMsg, setLogMsg] = SP_REACT.useState("");
    const sync = (p) => { apply(p); setS({ ...settings }); };
    const _ap = (injector && injector.p && injector.p.type) ? injector.p : PAYLOAD;
    const t = PAYLOAD.type ? _ap.type : "";
    const status = !t ? "No wallpaper baked yet — pick one in the Decky.wall gallery, then reload."
        : (t === "video" ? "🎬 Video" : "🌐 Web") + " wallpaper" + (_ap.title ? " · " + _ap.title : "");
    return (SP_JSX.jsxs(DFL.PanelSection, { title: "Live Wallpaper", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Active wallpaper", focusable: true, children: status }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Enabled", checked: s.enabled, onChange: (v) => sync({ enabled: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Status pill", description: "The on-screen active / appID popup. Turn off to hide all pills (the diagnostic box still shows if it fails to mount).", checked: s.showPill, onChange: (v) => sync({ showPill: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { try {
                        injector.reload();
                    }
                    catch (e) {
                        console.error(LOG, "reload", e);
                    } }, children: "Reload wallpaper" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", description: (logMsg || undefined), onClick: () => { setLogMsg("Saving\u2026"); try { lwExportLog().then(function (p) { setLogMsg(p ? ("Saved: " + p) : "Save failed"); }).catch(function () { setLogMsg("Save failed \u2014 install the latest plugin zip"); }); } catch (e) { setLogMsg("Save failed"); } }, children: "Export debug log" }) }), (t === "video" || t === "web") && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [t === "video" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Fit", rgOptions: [{ data: "cover", label: "Cover (fill)" }, { data: "contain", label: "Letterbox" }], selectedOption: s.fit, onChange: (o) => sync({ fit: o.data }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Dim", value: s.dim, min: 0, max: 80, step: 5, onChange: (v) => sync({ dim: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Brightness", value: s.bright, min: 40, max: 130, step: 5, onChange: (v) => sync({ bright: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Zoom", value: s.zoom, min: 100, max: 250, step: 5, onChange: (v) => sync({ zoom: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Position X", value: s.offx, min: -50, max: 50, step: 1, onChange: (v) => sync({ offx: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Position Y", value: s.offy, min: -50, max: 50, step: 1, onChange: (v) => sync({ offy: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => sync({ zoom: 100, offx: 0, offy: 0 }), children: "Reset position" }) })] })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Per-game wallpapers", description: (s.perGame !== false ? "On: each game can have its own wallpaper" : "Off: one wallpaper everywhere (smoothest)"), checked: s.perGame !== false, onChange: (v) => sync({ perGame: v }) }) }), (s.perGame !== false) && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Wallpaper on all games", description: (s.allGames !== false ? "On: games without their own pick use the default wallpaper" : "Off: only games you pick get a wallpaper \u2014 the rest show game art"), checked: s.allGames !== false, onChange: (v) => sync({ allGames: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Wallpaper on game pages", description: (s.gamePage === true ? "On: also plays on a game's page (the one with Play)" : "Off: a game's page shows its own art"), checked: s.gamePage === true, onChange: (v) => sync({ gamePage: v }) }) }), (s.gamePage === true) && SP_JSX.jsxs(SP_JSX.Fragment, { children: (function () { var gid = null, gname = ""; try { gid = lwRouteAppId() || (injector.focusAppId ? String(injector.focusAppId) : null); gname = injector.focusName || ""; } catch (e) { } var pm = s.gpPg || {}; var own = !!gid && pm[gid] != null; var rows = []; if (gid) rows.push(SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Game page position: " + (gname || ("app " + gid)), description: (own ? "Saved for this game. 0 top, 50 middle, 100 bottom" : "Using the default \u2014 move it to save one for this game"), value: (own ? pm[gid] : (s.gpY ?? 50)), min: 0, max: 100, step: 5, onChange: (v) => { var n = Object.assign({}, settings.gpPg || {}); n[gid] = v; sync({ gpPg: n }); } }) })); if (own) rows.push(SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { var n = Object.assign({}, settings.gpPg || {}); delete n[gid]; sync({ gpPg: n }); }, children: "Use default for this game" }) })); rows.push(SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Game page position: default", description: "For games without their own. 0 top, 50 middle, 100 bottom", value: (s.gpY ?? 50), min: 0, max: 100, step: 5, onChange: (v) => sync({ gpY: v }) }) })); return rows; })() }), /*LW325:gpgame*/ SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Per-game (beta)", focusable: false, children: (injector.focusAppId ? ((injector.focusName ? injector.focusName + "  " : "") + "appID " + injector.focusAppId + (injector._focusSrc ? " [" + injector._focusSrc + "]" : "")) : "scroll Home to focus a game") + "   \u00b7 lib " + ((injector.lib && injector.lib.length) || 0) }) }), (s.perGame !== false) && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Wallpaper for this game", rgOptions: [{ data: "default", label: (s.allGames === false ? "Default (game art)" : "Default wallpaper") }].concat(s.allGames === false ? [{ data: "home", label: "Main wallpaper" }] : []).concat((injector.lib || []).map(function (it) { return { data: it.id, label: it.name }; })).concat([{ data: "off", label: "Off (show game art)" }]), selectedOption: ((injector.pg && injector.focusAppId && injector.pg[injector.focusAppId] != null) ? (injector.pg[injector.focusAppId] === 0 ? "off" : injector.pg[injector.focusAppId]) : "default"), onChange: (o) => { try { injector.setAssign(o.data); } catch (e) { } setS({ ...settings }); } }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Pick wallpaper (beta)", focusable: false, children: "Tap a tile \u2014 swaps live, no desktop trip." }) }), (s.perGame !== false) && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Set as Home default", description: (defMode ? "Tap a tile = your main (Home) wallpaper" : "Tap a tile = the focused game"), checked: defMode, onChange: function (v) { setDefMode(v); } }) }), ...( (injector.lib && injector.lib.length)   ? [{ id: "default", name: ((defMode || injector.perGameOff) ? "Default (baked)" : (s.allGames === false ? "Default (game art)" : "Default")) }].concat((!defMode && !injector.perGameOff && s.allGames === false) ? [{ id: "home", name: "Main wallpaper" }] : []).concat((injector.lib || []).map(function (it) { return { id: it.id, name: it.name, tv: it.tv }; })).concat((defMode || injector.perGameOff) ? [] : [{ id: "off", name: "Off (game art)" }]).map(function (it) {       return SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: function () { try { if (defMode || injector.perGameOff) injector.setDefault(it.id); else injector.setAssign(it.id); } catch (e) { } setS({ ...settings }); }, children:         SP_JSX.jsxs("div", { style: { display: "flex", alignItems: "center", gap: "10px" }, children: [           SP_JSX.jsx("img", { src: ((it.id && it.id !== "default" && it.id !== "off" && it.id !== "home") ? injector.libItemUrl("wp/" + it.id + ".jpg" + (it.tv ? "?v=" + it.tv : "")) : lwThumb(it)), onError: function (e) { try { e.currentTarget.onerror = null; e.currentTarget.src = lwThumb(it); } catch (x) { } }, style: { width: "72px", height: "40px", objectFit: "cover", borderRadius: "4px", flex: "0 0 auto", border: "1px solid rgba(255,255,255,.15)" } }),           SP_JSX.jsx("span", { children: it.name })         ] }) }) });     })   : [ SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Pick wallpaper", focusable: false, children: "Add wallpapers with \uFF0BLibrary in the desktop picker first." }) }) ] ), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { try { injector.resetAssign(); } catch (e) { } setS({ ...settings }); }, children: "Reset per-game assignments" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Pause while playing", checked: s.pauseInGame, description: "Freezes the wallpaper when a game runs", onChange: (v) => sync({ pauseInGame: v }) }) })] }));
}
var index = definePlugin(() => ({
    name: "Live Wallpaper", titleView: SP_JSX.jsx("div", { children: "Live Wallpaper" }), alwaysRender: false,
    content: SP_JSX.jsx(Content, {}), icon: SP_JSX.jsx(FaPhotoVideo, {}),
    onDismount() { try { if (_lwSaveT) { try { clearTimeout(_lwSaveT); } catch (e) { } _lwSaveT = 0; lwBEPersistNow(); } } catch (e) { } /*LW321:flush*/ try {
        injector.stop();
    }
    catch (e) {
        console.error(LOG, "onDismount failed", e);
    } },
}));

export { index as default };
//# sourceMappingURL=index.js.map
