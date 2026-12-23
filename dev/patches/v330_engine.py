# v3.3.0 engine: wallpapers from the plugin's own list (Workshop, SD cards, own videos), failures shown, web isolation, shuffle.
# Usage: python3 v330_engine.py ENGINE.js   (each edit must match exactly once)
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90]); s = s.replace(a, b)

rep("""if(/^(url\\(["']?)?data:|\\/plugins\\//.test(u)) return null; /*LW321:noplugin*/""", """if(/^(url\\(["']?)?data:|\\/plugins\\/|^(url\\(["']?)?https?:\\/\\/(localhost|127\\.0\\.0\\.1):/.test(u)) return null; /*LW321:noplugin*/""")
rep("var PG_KEY=\"live-wallpaper.pergame.v1\";\n", """var PG_KEY="live-wallpaper.pergame.v1";
// ---- Wallpapers on this device (v3.3.0) ----
// The backend lists every wallpaper and serves it from its own local address (main.py, "Wallpapers"). A pick is an ID:
// it resolves to a library copy if there is one, else to this list, so a plugin update can't lose it.
var LW_ROUTE = "/live-wallpaper", LW_WAIT = { type: "", wait: true };
var _lwW = { state: "loading", items: {}, media: "", web: "", folders: [], err: "", by: Date.now() + 8000 };
var _lwFav = [], _lwRecent = [], _lwNames = {}, _lwSh = { day: "", id: "" }, _lwSubs = [], _lwLoadP = null;
function lwPing() { _lwSubs.slice().forEach(function (f) { try { f(); } catch (e) { } }); }
function lwWait() { return _lwW.state === "loading" && Date.now() < _lwW.by; }
function lwEnc(p) { return String(p).split("/").map(encodeURIComponent).join("/"); }
function lwItemPayload(it) {
  if (!it || it.no) return null;
  if (it.type === "video" && _lwW.media) return { type: "video", video: _lwW.media + "/i/" + it.id + "/" + lwEnc(it.file) + "?v=" + it.added, title: it.name, id: it.id };
  if (it.type === "web" && _lwW.web) return { type: "web", url: _lwW.web + "/i/" + it.id + "/" + lwEnc(it.file) + "?v=" + it.added + "-" + (it.ov || ""), title: it.name, id: it.id, iso: 1 };
  return null;
}
// A web wallpaper is someone else's page. On Decky's address it could ask Decky for its access key, so it plays from the
// backend's own web address; without the new backend it gets a sandbox with no address at all.
function lwWebSafe(p) {
  if (!p || p.type !== "web" || !p.url || p.iso || p.sand) return p;
  var m = /^http:\\/\\/localhost:1337\\/plugins\\/Live%20Wallpaper\\/dist\\/wp\\/(.+)$/.exec(p.url);
  if (m && _lwW.web) return { type: "web", url: _lwW.web + "/wp/" + m[1], title: p.title, iso: 1 };
  if (m && lwWait()) return LW_WAIT;
  return Object.assign({}, p, { sand: 1 });
}
function lwItemsLoad() {
  if (_lwLoadP) return _lwLoadP;
  var ask; try { ask = Promise.resolve(lwBECall("wallpapers")); } catch (e) { ask = Promise.reject(e); }
  var w = (typeof window !== "undefined" ? window : globalThis); ask = Promise.race([ask, new Promise(function (_, no) { (w.setTimeout || setTimeout)(function () { no(new Error("the plugin did not answer")); }, 15000); })]); // a call into a backend that just died never ends
  _lwLoadP = ask.then(function (r) {
    if (!r || r.ok !== true || !Array.isArray(r.items)) throw new Error((r && r.error) || "no list");
    var m = {}; r.items.forEach(function (i) { if (i && i.id) m[i.id] = i; });
    _lwW.items = m; var at = function (port) { return port ? "http://localhost:" + port + "/" + r.key : ""; }; _lwW.media = at(r.media); _lwW.web = at(r.web); _lwW.folders = r.folders || []; _lwW.skipped = r.skipped || 0; _lwW.state = "ok"; _lwW.err = "";
  }).catch(function (e) { if (_lwW.state !== "ok") _lwW.state = "none"; _lwW.err = String((e && e.message) || e || "").slice(0, 200); lwLog("list: " + _lwW.err); }).then(function () {
    _lwLoadP = null; try { lwShuffle(); } catch (e) { } try { if (injector) injector.itemsChanged(); } catch (e) { } lwPing(); return _lwW.state;
  });
  return _lwLoadP;
}
function lwIds(a, max) { return Array.isArray(a) ? a.filter(function (x, i) { return typeof x === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(x) && a.indexOf(x) === i; }).slice(0, max) : []; }
function lwBakeKey() { if (!PAYLOAD || !PAYLOAD.type) return ""; var k = lwKeyOf(PAYLOAD), h = 5381; for (var i = 0; i < k.length; i++) h = ((h * 33) ^ k.charCodeAt(i)) >>> 0; return "b" + h.toString(36); }
function lwNameOf(id) { if (_lwW.items[id]) return _lwW.items[id].name; try { for (var i = 0; i < injector.lib.length; i++) if (injector.lib[i].id === id) return injector.lib[i].name; } catch (e) { } return _lwNames[id] || ""; }
function lwCanPlay(id) { if (id === "baked") return !!PAYLOAD.type; try { if (injector.lib.some(function (x) { return x.id === id; })) return true; } catch (e) { } return !!lwItemPayload(_lwW.items[id]); }
// Use a wallpaper: target "main", or a game's appID.
function lwPick(id, target) {
  if (!lwCanPlay(id)) return false;
  if (id !== "baked") { _lwNames[id] = lwNameOf(id); _lwRecent = lwIds([id].concat(_lwRecent), 12); } injector._fail = null; injector._hold = null;
  if (target === "main") { if (lwShuffleOn()) _lwSh = { day: lwToday(), id: id, up: 1 }; injector.setDefault(id); } else injector.setAssign(id, String(target));
  if (!settings.enabled) apply({ enabled: true });
  lwBEPersistNow(); lwPing(); return true;
}
function lwFav(id) { _lwFav = _lwFav.indexOf(id) >= 0 ? _lwFav.filter(function (x) { return x !== id; }) : lwIds([id].concat(_lwFav), 500); _lwNames[id] = lwNameOf(id); lwBEPersistNow(); lwPing(); }
// Shuffle: another main wallpaper each day, or each time the device starts or wakes. Your own choice stays saved underneath.
function lwToday() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function lwShuffleOn() { return settings.shuffle === "day" || settings.shuffle === "wake"; }
function lwShuffle(woke) {
  if (!lwShuffleOn()) { if (_lwSh.id) { _lwSh = { day: "", id: "" }; injector.itemsChanged(); lwBEPersistNow(); } return; }
  if (_lwW.state !== "ok") return;
  var have = _lwSh.id && lwCanPlay(_lwSh.id);
  if (have && (settings.shuffle === "day" ? _lwSh.day === lwToday() : (_lwSh.up && !woke))) return;
  var pool = _lwFav.filter(lwCanPlay); if (pool.length < 2) pool = Object.keys(_lwW.items).filter(function (k) { return _lwW.items[k].type === "video" && lwCanPlay(k); });
  pool = pool.filter(function (k) { return k !== _lwSh.id; }); if (!pool.length) return;
  _lwSh = { day: lwToday(), id: pool[Math.floor(Math.random() * pool.length)], up: 1 }; lwLog("shuffle -> " + _lwSh.id); injector.itemsChanged(); lwBEPersistNow(); lwPing();
}
""")
rep("""function lwOnAppPage() {""", """function lwOnPicker() { return lwRoutePaths().some(function (p) { return p.indexOf(LW_ROUTE) >= 0; }); }
function lwOnAppPage() {""")
# constructor + diagnostics
rep("if (!this.mounts.length && !this._suspend && !this._onApp && !this.has()) /*LW326:diagbaked*/", "if (!this.mounts.length && !this._suspend && !this._onApp && !this.has() && !this._anyPick()) /*LW326:diagbaked*/")
rep('"NO — bake a wallpaper in Decky.wall"', '"NO — choose a wallpaper in Quick Access"')
rep('" type=" + (this.p.type || "?")', '" type=" + ((this.p && this.p.type) || "?")')
# art comes back when a video can't play
rep("            media = v;\n        } else {", """            { const _sf = this, _pp = this.p; v.addEventListener("error", function () { _sf._mediaFailed(v, _pp); }); v.addEventListener("playing", function () { if (_sf._fail && _sf._fail.id === (_pp.id || lwKeyOf(_pp))) { _sf._fail = null; lwPing(); } }); } /*LW330:fail*/
            media = v;
        } else {""")
rep("""            if (!this.p.url && this.p.html) f.setAttribute("sandbox", "allow-scripts"); /*LW321:sandbox*/""", """            f.setAttribute("sandbox", this.p.iso ? "allow-scripts allow-same-origin" : "allow-scripts"); /*LW321:sandbox LW330:iso*/""")
rep("    _swapMedia(want){\n", """    _anyPick() { return !!((this.lib && this.lib.length) || Object.keys(_lwW.items).length || lwWait()); }
    // The list arrived or changed (new subscription, other port, other options): resolve every pick again.
    itemsChanged() { try { var k = this._curKey; this._applyHomeDefault(); this._curKey = k; if (this.running) this.applyForFocus(); } catch (e) { } }
    _mediaFailed(v, p) { try {
        if (v.__lwDead) return; var id = p.id || lwKeyOf(p), self = this, w = (typeof window !== "undefined" ? window : globalThis);
        var f = this._fail; if (!f || f.id !== id) f = this._fail = { id: id, n: 0 }; f.n++; f.title = p.title || ""; f.code = (v.error && v.error.code) || 0; f.again = f.n < 7 && f.code !== 3 && /^http/.test(p.video || ""); /* a drive may need a minute after sleep */
        lwLog("video failed (" + f.n + ") code " + f.code + " " + String(p.video || "").slice(0, 90)); this._hold = lwKeyOf(p); var hold = this._hold;
        for (const m of [...this.mounts]) this.removeMount(m); this.mounts = []; this.pilled = false; this._dropSpare(); this._unhideAll();
        if (f.again) (w.setTimeout || setTimeout)(function () { if (self._fail !== f || !self.running) return; lwItemsLoad().then(function () { if (self._fail !== f) return; if (self._hold === hold) self._hold = null; self._curKey = null; self.applyForFocus(); }); }, [1500, 6000][f.n - 1] || 45000);
        lwPing();
    } catch (e) { } } /*LW330:fail*/
    _swapMedia(want){
""")
rep("    reload() { this._dropSpare();", "    reload() { this._fail = null; this._hold = null; this._dropSpare();")
# after a game a web wallpaper loads again: its address is old if the backend restarted meanwhile
rep("""            this.paused = sp;
            for (const m""", """            this.paused = sp;
            if (!sp && this.p && this.p.iso) lwItemsLoad();
            for (const m""")
# waking up: Steam has no steady signal for it, but the tick (every 1.5 s at most) stops while the device sleeps
rep("""    tick() {
        if (!this.running)
            return;
""", """    tick() {
        if (!this.running)
            return;
        { const _now = Date.now(), _gap = _now - (this._tickT || _now); this._tickT = _now; if (_gap > 150000) { lwLog("woke up after " + Math.round(_gap / 60000) + " min"); this._fail = null; this._hold = null; try { lwShuffle(true); } catch (e) { } lwItemsLoad(); } } /*LW330:wake*/
""")
rep("""        if (this._suspend) return;
        const sp =""", """        if (this._suspend) return;
        if (Date.now() - (this._shT || 0) > 60000) { this._shT = Date.now(); try { lwShuffle(); } catch (e) { } if (!this.has() || this._suspend) return; }
        if (this._hold && this._hold === lwKeyOf(this.p)) return; /*LW330:fail*/
        const sp =""")
rep("var _gpNow = lwOnAppPage(); if (_gpNow && this.gamePageOn !== true) {", "var _pick = lwOnPicker(), _gpNow = lwOnAppPage(); if (_pick || (_gpNow && this.gamePageOn !== true)) {")
rep('lwLog("game page -> hide");', 'lwLog(_pick ? "picker open -> park" : "game page -> hide");')
# picks resolve through one function
rep("""    _libPayloadById(id){ if(!id||id==="default"||id==="baked") return this._bakedP; if(id==="off") return null; if(id==="test") return {type:"video", video:LW_TEST_URL, title:"Test clip"}; for(var i=0;i<this.lib.length;i++){ if(this.lib[i].id===id){ var it=this.lib[i]; if((it.type||"video")==="web") return {type:"web", url:this.libItemUrl(it.file), title:it.name}; return {type:"video", video:this.libItemUrl(it.file), title:it.name}; } } return this._bakedP; }
    _applyHomeDefault(){ try{ var id=((this._homeDefId!=null)?this._homeDefId:defLoad()); this.baseP = id ? (this._libPayloadById(id)||this._bakedP) : this._bakedP; this.p = this.baseP; this._curKey = lwKeyOf(this.p); }catch(e){ this.baseP=this._bakedP; } }""",
"""    // What an ID plays: a payload, LW_WAIT while the list is on its way, undefined when it's gone or can't play.
    _resolve(id){ if(!id||id==="default"||id==="baked") return lwWebSafe(this._bakedP); if(id==="off") return null; if(id==="test") return {type:"video", video:LW_TEST_URL, title:"Test clip"};
        for(var i=0;i<this.lib.length;i++){ if(this.lib[i].id===id){ var it=this.lib[i]; if((it.type||"video")==="web") return lwWebSafe({type:"web", url:this.libItemUrl(it.file), title:it.name, id:id}); return {type:"video", video:this.libItemUrl(it.file), title:it.name, id:id}; } }
        var p=lwItemPayload(_lwW.items[id]); if(p) return p; return lwWait()?LW_WAIT:undefined; }
    _homeId(){ if(_lwSh.id&&lwShuffleOn()) return _lwSh.id; return (this._homeDefId!=null)?this._homeDefId:defLoad(); }
    _libPayloadById(id){ var p=this._resolve(id); if(p===undefined) p=lwWebSafe(this._bakedP); return p===LW_WAIT?null:p; }
    _applyHomeDefault(){ try{ this.baseP=this._libPayloadById(this._homeId()); this.p=this.baseP; this._curKey=lwKeyOf(this.p); }catch(e){ this.baseP=this._bakedP; } }""")
rep("""if(a==="home") return this.baseP; if(a==="test") return {type:"video", video:LW_TEST_URL, title:"Test clip"}; for(var i=0;i<this.lib.length;i++){ if(this.lib[i].id===a){ var it=this.lib[i]; if((it.type||"video")==="web") return {type:"web", url:this.libItemUrl(it.file), title:it.name}; return {type:"video", video:this.libItemUrl(it.file), title:it.name}; } } } return this.defOff""", """if(a==="home") return this.baseP; var _rp=this._resolve(a); if(_rp===LW_WAIT) return null; if(_rp!==undefined) return _rp; } return this.defOff""")
rep("else { this._homeDefId=id; defSave(id); this.baseP=this._libPayloadById(id)||this._bakedP; } this.p=this.baseP; this._curKey=null; this.applyForFocus();", "else { this._homeDefId=id; defSave(id); } this._applyHomeDefault(); this._curKey=null; this.applyForFocus();")
rep("""this._homeDefId=""; defSave(""); this.baseP=this._bakedP; }""", """this._homeDefId=""; defSave(""); }""")
rep("""    setAssign(val){ if(!this.pg){ this.pg=pgLoad(); } if(this.focusAppId){ if(val==="default"){ delete this.pg[this.focusAppId]; } else if(val==="off"){ this.pg[this.focusAppId]=0; } else { this.pg[this.focusAppId]=val; } if(!_lwHydrated){ _lwPgPre=_lwPgPre||{}; _lwPgPre[this.focusAppId]=(val==="default")?null:this.pg[this.focusAppId]; }""", """    setAssign(val, appid){ if(!this.pg){ this.pg=pgLoad(); } var _aid=appid||this.focusAppId; if(_aid){ if(val==="default"){ delete this.pg[_aid]; } else if(val==="off"){ this.pg[_aid]=0; } else { this.pg[_aid]=val; } if(!_lwHydrated){ _lwPgPre=_lwPgPre||{}; _lwPgPre[_aid]=(val==="default")?null:this.pg[_aid]; }""")
rep("if(!this.running||this.paused||this.perGameOff||!this.has()) return; /*LW321:scangate*/", "if(!this.running||this.paused||this.perGameOff||(!this.has()&&!this._anyPick())||lwOnPicker()) return; /*LW321:scangate LW330:libonly*/")
# nothing to show yet: applyForFocus must cope with an empty main wallpaper
rep("var want=this.libPayload(this.focusAppId); lwLog(", "var want=this.libPayload(this.focusAppId); if(want&&!want.type&&this.mounts.length) want=null; lwLog(")
# saved state
rep("return JSON.stringify({ ver: 1, settings: settings, pg: pg, def: def });", """var keep = {}; [def].concat(_lwFav, _lwRecent, Object.keys(pg).map(function (k) { return pg[k]; })).forEach(function (i) { if (_lwNames[i]) keep[i] = _lwNames[i]; });
  return JSON.stringify({ ver: 1, settings: settings, pg: pg, def: def, bk: lwBakeKey(), fav: _lwFav, recent: _lwRecent, names: keep, sh: _lwSh });""")
rep("""if (o.fit === "cover" || o.fit === "contain") r.fit = o.fit; return r; }""", """if (o.fit === "cover" || o.fit === "contain") r.fit = o.fit; if (o.shuffle === "off" || o.shuffle === "day" || o.shuffle === "wake") r.shuffle = o.shuffle; return r; }""")
rep("""var _dv = (_lwDefPre !== undefined) ? _lwDefPre : (typeof d.def === "string" ? d.def : ""); /*LW326:preedits*/""", """_lwFav = lwIds(d.fav, 500); _lwRecent = lwIds(d.recent, 12); _lwNames = {}; if (d.names && typeof d.names === "object") for (var _nk in d.names) if (typeof d.names[_nk] === "string") _lwNames[_nk] = d.names[_nk].slice(0, 200); _lwSh = (d.sh && typeof d.sh.id === "string") ? { day: String(d.sh.day || ""), id: d.sh.id } : { day: "", id: "" };
    var _dv = (_lwDefPre !== undefined) ? _lwDefPre : (typeof d.def === "string" ? d.def : ""); /*LW326:preedits*/ if (_lwDefPre === undefined && lwBakeKey() && d.bk !== lwBakeKey()) { _lwNewBake = true; if (_dv) lwLog("new desktop bake wins over the Quick Access default"); _dv = ""; } /*LW330:bakewins*/""")
rep('["enabled","pauseInGame","showPill","perGame","allGames","gamePage"]', '["enabled","pauseInGame","showPill","perGame","allGames","gamePage","blurAdult","updateCheck"]')
rep("var _lwPanelSet = null; var _lwPre = {};", "var _lwPanelSet = null; var _lwPre = {}, _lwNewBake = false;")
rep("_lwPgPre = null; _lwDefPre = undefined; if (_hadPre || _hadEd) lwBEPersistNow(); })", "_lwPgPre = null; _lwDefPre = undefined; if (_hadPre || _hadEd || _lwNewBake) lwBEPersistNow(); _lwNewBake = false; lwItemsLoad().then(function (st) { if (st === \"none\") [5000, 20000].forEach(function (ms) { (w.setTimeout || setTimeout)(function () { if (_lwW.state !== \"ok\") lwItemsLoad(); }, ms); }); }); })")
rep("    injector.setConfig(toCfg(settings));\n    if (settings.enabled)\n        injector.start();\n    else", "    injector.setConfig(toCfg(settings));\n    if (next && next.shuffle !== undefined) lwShuffle(true);\n    if (settings.enabled)\n        injector.start();\n    else")
rep("lwHydrate();\nfunction apply(next)", "lwHydrate();\n(function () { var w = (typeof window !== \"undefined\" ? window : globalThis); (w.setTimeout || setTimeout)(function () { if (_lwW.state === \"loading\") { try { injector.itemsChanged(); } catch (e) { } lwPing(); } }, 8200); })(); // no list after 8 s: go on without it\nfunction apply(next)")
rep("engine v3.2.7", "engine v3.3.0")
s = s.replace("bk: lwBakeKey()", "bk: lwBakeKey()")
ui = "".join(open(__file__.replace("v330_engine.py", f), encoding="utf-8").read() for f in ("v330_ui.js", "v330_notice.js"))
rep("function Content() {\n", ui + "function Content() {\n")
# Quick Access: status, the button, quick picks
rep("""    const status = !t ? "No wallpaper baked yet — pick one in the Decky.wall gallery, then reload."
        : (t === "video" ? "🎬 Video" : "🌐 Web") + " wallpaper" + (_ap.title ? " · " + _ap.title : "");
""", "    const [, bump] = SP_REACT.useState(0); SP_REACT.useEffect(function () { return lwSub(function () { bump(function (x) { return x + 1; }); }); }, []); SP_REACT.useEffect(function () { lwUpdateCheck(); }, []);\n")
rep("""const t = PAYLOAD.type ? _ap.type : "";""", """const t = _ap.type || "";""")
rep("""const _ap = (injector && injector.p && injector.p.type) ? injector.p : PAYLOAD;""", """const _ap = (injector && injector.p && injector.p.type) ? injector.p : PAYLOAD; /*LW330:libonly*/""")
rep("""SP_JSX.jsx(DFL.Field, { label: "Active wallpaper", focusable: true, children: status }) }),""", """SP_JSX.jsx(DFL.Field, { label: "Now", focusable: true, description: lwStatus() }) }), ...lwUpdateRow(), ...lwQuick(),""")
rep("""onChange: (v) => sync({ pauseInGame: v }) }) })] }));""", """onChange: (v) => sync({ pauseInGame: v }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Tell me about new versions", description: "Asks GitHub once a day when you open this panel. Never installs anything.", checked: s.updateCheck !== false, onChange: (v) => sync({ updateCheck: v }) }) })] }));""")
# the old tile list (library copies only) gives way to the quick picks
i = s.index('SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Pick wallpaper (beta)"')
j = s.index('SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { try { injector.resetAssign(); }')
assert 0 < j - i < 4500; s = s[:i] + s[j:]
rep("const [defMode, setDefMode] = SP_REACT.useState(false); ", "")
rep('(injector.lib || []).map(function (it) { return { data: it.id, label: it.name }; })).concat([{ data: "off", label: "Off (show game art)" }])',
    'lwIds((injector.lib || []).map(function (it) { return it.id; }).concat([(injector.pg || {})[injector.focusAppId]], _lwFav, _lwRecent).filter(function (x) { return x && x !== "home"; }), 600).map(function (id) { return { data: id, label: lwNameOf(id) || id }; })).concat([{ data: "off", label: "Off (show game art)" }])')
rep('label: "Per-game (beta)", focusable: false', 'label: "Focused game", focusable: false')
rep(' + "   \\u00b7 lib " + ((injector.lib && injector.lib.length) || 0) })', ' })')
# the page
rep("var index = definePlugin(() => ({\n", """var index = definePlugin(() => { try { globalThis.__LW_PAGE = LwPicker; /* Steam keeps the first page component until it restarts: always hand over to the newest */ api.routerHook.addRoute(LW_ROUTE, function () { return SP_JSX.jsx(globalThis.__LW_PAGE, {}); }, { exact: true }); } catch (e) { console.error(LOG, "picker page", e); }
  return ({
""")
rep("    onDismount() { try {", "    onDismount() { try { api.routerHook.removeRoute(LW_ROUTE); } catch (e) { } try {")
rep('        console.error(LOG, "onDismount failed", e);\n    } },\n}));', '        console.error(LOG, "onDismount failed", e);\n    } },\n}); });')
open(p, "w", encoding="utf-8").write(s); print("patched", len(s))
