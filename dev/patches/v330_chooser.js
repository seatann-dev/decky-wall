// ==== Choosing wallpapers in Game Mode (v3.3.0) ====
// A separate piece on top of the wallpaper engine, which is v3.2.7's line for line (tests/frozen_test.py). It fills the
// engine's own library (injector.lib) and calls what the engine always had: setDefault, setAssign, applyForFocus.
// Two methods are wrapped from outside, below: where a library file lives, and the fence around web wallpapers.
var J = SP_JSX.jsx, LC_ROUTE = "/live-wallpaper", LC_CACHE = "live-wallpaper.chooser.v1", LC_VERSION = "3.3.0", LC_1337 = "http://localhost:1337/plugins/Live%20Wallpaper/dist/";
// Saved (chooser.json): lib = your library [{id, name}], hide = library copies from the selector you removed, bk = the last
// desktop bake seen, shuffle / own / sh = shuffling and your own choice underneath, blur, upd = the switches, look = the colours.
var LC = { lib: [], hide: [], bk: null, shuffle: "off", own: "", sh: { day: "", id: "" }, blur: false, upd: true, look: "black" };
var LW = { state: "loading", items: {}, media: "", web: "", folders: [], err: "" }; // what the backend found on this device
var _lcSubs = [], _lcAsk = null, _lcKnown = {}, _lcBase = null, _lcTimer = 0, _lcTick = 0, _lcLast = "", _lcReady, _lcIsReady = new Promise(function (r) { _lcReady = r; });
var lcWin = function () { return typeof window !== "undefined" ? window : globalThis; };
function lcSub(f) { _lcSubs.push(f); return function () { _lcSubs = _lcSubs.filter(function (x) { return x !== f; }); }; }
function lcPing() { _lcSubs.slice().forEach(function (f) { try { f(); } catch (e) { } }); }
function lcEnc(p) { return String(p).split("/").map(encodeURIComponent).join("/"); }
function lcCall(m, a, b) { try { return Promise.resolve(b === undefined ? (a === undefined ? api.call(m) : api.call(m, a)) : api.call(m, a, b)); } catch (e) { return Promise.reject(e); } }
function lcToast(title, body) { try { api.toaster.toast({ title: title, body: body, duration: 3000 }); } catch (e) { } }

// ---- the two wrapped engine methods ----
(function () {
  var url = LiveInjector.prototype.libItemUrl, make = LiveInjector.prototype._makeMedia;
  LiveInjector.prototype.libItemUrl = function (file) {
    if (/^https?:/.test(file)) return file; // not in the plugin folder: the chooser gives the whole address
    return url.call(this, file);
  };
  // A web wallpaper is someone else's page. On Decky's own address it could ask Decky for its access key, so it plays from
  // the backend's web address; with an older backend it gets a sandbox without any address. Videos pass through untouched.
  LiveInjector.prototype._makeMedia = function (doc, win) {
    var p = this.p, self = this;
    if (!p || p.type !== "web" || !p.url) return make.call(this, doc, win);
    this.p = { type: "web" }; var f; try { f = make.call(this, doc, win); } finally { this.p = p; }
    var go = function () { lcWebSafe(p); f.setAttribute("sandbox", LW.web && p.url.indexOf(LW.web) === 0 ? "allow-scripts allow-same-origin" : "allow-scripts"); if (!self.paused) f.src = p.url; };
    if (LW.state !== "loading") go(); else { f.setAttribute("sandbox", "allow-scripts"); _lcIsReady.then(function () { if (!f.__lwDead) go(); }); }
    return f;
  };
})();
function lcWebSafe(p) { // same wallpaper, safe address: the engine must not take it for another one and load it twice
  if (!LW.web || p.url.indexOf(LC_1337 + "wp/") !== 0) return; var was = lwKeyOf(p); p.url = LW.web + "/wp/" + p.url.slice((LC_1337 + "wp/").length); if (injector && injector._curKey === was) injector._curKey = lwKeyOf(p);
}

// ---- the list and the library ----
function lcEntry(it) { // what the engine's library holds for a wallpaper, or null when it can't play
  if (!it || it.no) return null; var v = "?v=" + it.added;
  if (it.near) return { id: it.id, name: it.name, type: "video", file: "workshop/431960/" + it.id + "/" + lcEnc(it.file) + v };
  if (it.type === "video" && LW.media) return { id: it.id, name: it.name, type: "video", file: LW.media + "/i/" + it.id + "/" + lcEnc(it.file) + v };
  if (it.type === "web" && LW.web) return { id: it.id, name: it.name, type: "web", file: LW.web + "/i/" + it.id + "/" + lcEnc(it.file) + v + "-" + (it.ov || "") };
  return null;
}
function lcBaked() { if (!_lcBase) _lcBase = lwParseLib(); return _lcBase.filter(function (x) { return LC.hide.indexOf(x.id) < 0; }); }
function lcHas(id) { return LC.lib.some(function (x) { return x.id === id; }) || lcBaked().some(function (x) { return x.id === id; }); }
function lcName(id) { var i = LW.items[id] || LC.lib.concat(lcBaked()).filter(function (x) { return x.id === id; })[0]; return (i && i.name) || ""; }
function lcCanPlay(id) { return id === "baked" ? !!PAYLOAD.type : lcBaked().some(function (x) { return x.id === id; }) || !!lcEntry(LW.items[id]); }
// Fill the engine's library and let it look again, the way it does after loading its settings.
function lcFill() {
  if (!injector) return; var baked = lcBaked(), seen = {}, out = [];
  baked.forEach(function (x) { seen[x.id] = 1; out.push(x); });
  LC.lib.forEach(function (x) { var e = seen[x.id] ? null : (LW.state === "ok" ? lcEntry(LW.items[x.id]) : _lcKnown[x.id]); if (e) { seen[x.id] = 1; out.push(e); if (/^workshop\//.test(e.file)) _lcKnown[x.id] = e; } });
  if (PAYLOAD.type === "web" && PAYLOAD.url) lcWebSafe(PAYLOAD);
  var now = JSON.stringify(out); if (now === _lcLast) return; // nothing new: leave the engine alone
  if (_lcLast === "" && now === JSON.stringify(injector.lib)) { _lcLast = now; return; }
  injector.lib = out; if (!_lwHydrated) return; _lcLast = now;
  var k = injector._curKey; injector._applyHomeDefault(); injector._curKey = k; if (injector.running) injector.applyForFocus();
}
function lcSave() {
  var t = JSON.stringify(LC); try { localStorage.setItem(LC_CACHE, JSON.stringify({ lc: LC, known: _lcKnown })); } catch (e) { }
  if (LW.state === "ok") lcCall("chooser_save", t).catch(function () { });
}
function lcTake(d) { // saved state, checked field by field
  var str = function (x) { return typeof x === "string"; }, okId = function (x) { return str(x) && /^[A-Za-z0-9_-]{1,64}$/.test(x); }, dup = {};
  if (!d || typeof d !== "object") return false;
  if (Array.isArray(d.lib)) LC.lib = d.lib.filter(function (x) { if (!x || !okId(x.id) || dup[x.id]) return false; dup[x.id] = 1; return true; }).map(function (x) { return { id: x.id, name: str(x.name) ? x.name.slice(0, 200) : x.id }; }).slice(0, 1000);
  if (Array.isArray(d.hide)) LC.hide = d.hide.filter(okId); if (str(d.bk)) LC.bk = d.bk; if (d.shuffle === "day" || d.shuffle === "wake" || d.shuffle === "off") LC.shuffle = d.shuffle;
  if (str(d.own)) LC.own = d.own; if (d.sh && str(d.sh.id)) LC.sh = { day: String(d.sh.day || ""), id: d.sh.id }; if (typeof d.blur === "boolean") LC.blur = d.blur; if (typeof d.upd === "boolean") LC.upd = d.upd; if (str(d.look) && LC_LOOKS.hasOwnProperty(d.look)) LC.look = d.look;
  return true;
}
function lcBakeKey() { if (!PAYLOAD.type) return ""; var k = _lcBakeRaw, h = 5381; for (var i = 0; i < k.length; i++) h = ((h * 33) ^ k.charCodeAt(i)) >>> 0; return "b" + h.toString(36); }
var _lcBakeRaw = lwKeyOf(PAYLOAD);
function lcLoad() {
  if (_lcAsk) return _lcAsk; var first = LW.state !== "ok";
  var late = new Promise(function (_, no) { (lcWin().setTimeout || setTimeout)(function () { no(new Error("the plugin did not answer")); }, 15000); }); // a call into a backend that just died never ends
  _lcAsk = Promise.race([lcCall("wallpapers"), late]).then(function (r) {
    if (!r || r.ok !== true || !Array.isArray(r.items)) throw new Error((r && r.error) || "no list");
    var m = {}, at = function (port) { return port ? "http://localhost:" + port + "/plugins/" + r.key : ""; }; r.items.forEach(function (i) { if (i && i.id) m[i.id] = i; });
    LW.items = m; LW.media = at(r.media); LW.web = at(r.web); LW.folders = r.folders || []; LW.state = "ok"; LW.err = "";
    if (first) lcFirst(r.saved); lcFill();
  }).catch(function (e) { if (LW.state !== "ok") LW.state = "none"; LW.err = String((e && e.message) || e || "").slice(0, 200); lwLog("chooser: " + LW.err); }).then(function () { _lcAsk = null; _lcReady(); try { lcShuffle(); } catch (e) { } lcPing(); return LW.state; });
  return _lcAsk;
}
function lcFirst(saved) {
  var known = lcTake(saved) && Array.isArray(saved.lib), add = function (id) { if (typeof id === "string" && !/^(|default|home|baked|test|off)$/.test(id) && !lcHas(id) && LW.items[id]) LC.lib.push({ id: id, name: LW.items[id].name }); };
  // whatever is in use belongs to the library: the picks from before this version, too
  add(injector._homeDefId); add(LC.own); var pg = injector.pg || {}; Object.keys(pg).forEach(function (k) { add(pg[k]); });
  // "Use this" on the desktop wins over an older choice made in Quick Access
  var bk = lcBakeKey(); if (bk && LC.bk !== bk && injector._homeDefId) { lwLog("new desktop bake: it becomes the main wallpaper"); LC.own = ""; LC.sh = { day: "", id: "" }; injector.setDefault("default"); }
  var changed = LC.bk !== bk || !known; LC.bk = bk; if (changed) lcSave();
}
function lcBoot() { // after the engine has its settings; the library from last time is there at once
  try { var c = JSON.parse(localStorage.getItem(LC_CACHE) || "null"); if (c) { lcTake(c.lc); if (c.known && typeof c.known === "object") for (var k in c.known) { var e = c.known[k]; if (e && e.id === k && /^workshop\/431960\/\d+\//.test(e.file) && e.type === "video") _lcKnown[k] = { id: k, name: String(e.name || k), type: "video", file: e.file }; } lcFill(); } } catch (e) { }
  var n = 0, T = lcWin().setTimeout || setTimeout, wait = function () { if (_lcOff) return; if (!_lwHydrated) { if (++n === 32) { LW.state = "none"; LW.err = "the plugin did not answer"; _lcReady(); lcPing(); } T(wait, n < 40 ? 250 : 2000); return; } lcFill(); lcLoad().then(function (st) { if (st === "none") [5000, 20000].forEach(function (ms) { T(function () { if (LW.state !== "ok" && !_lcOff) lcLoad(); }, ms); }); }); };
  wait();
}
var _lcOff = false;

// ---- choosing ----
function lcAdd(id) { if (lcHas(id)) return false; LC.hide = LC.hide.filter(function (x) { return x !== id; }); if (!lcHas(id)) LC.lib.unshift({ id: id, name: lcName(id) || id }); lcFill(); lcSave(); lcPing(); return true; }
function lcAssign(app, val) { // for any game, not only the one in focus
  app = String(app); if (String(injector.focusAppId || "") === app) { injector.setAssign(val); return; }
  if (!injector.pg) injector.pg = pgLoad(); if (val === "default") delete injector.pg[app]; else injector.pg[app] = val === "off" ? 0 : val; pgSave(injector.pg);
}
function lcPick(id, target) { // target: "main" or a game's appID
  if (!lcCanPlay(id)) return false; if (id !== "baked") lcAdd(id); var none = !injector.has();
  if (target === "main" || none) { if (LC.shuffle !== "off") { LC.own = id; LC.sh = { day: lcToday(), id: id, up: 1 }; lcSave(); } injector.setDefault(id); }
  if (target !== "main") { lcAssign(target, id); if (none) lcToast("Main wallpaper", "You had none, so this is it too."); }
  if (!settings.enabled) apply({ enabled: true }); lcPing(); return true;
}
function lcUses(id) { var pg = injector.pg || {}; return { main: (LC.shuffle !== "off" ? LC.own : injector._homeDefId) === id, games: Object.keys(pg).filter(function (k) { return pg[k] === id; }) }; }
function lcRemove(id) { // out of the library, and out of use; the file itself stays where it is
  var u = lcUses(id), playing = injector._homeDefId === id, base = _lcBase || (_lcBase = lwParseLib());
  u.games.forEach(function (g) { lcAssign(g, "default"); });
  LC.lib = LC.lib.filter(function (x) { return x.id !== id; }); if (base.some(function (x) { return x.id === id; }) && LC.hide.indexOf(id) < 0) LC.hide.push(id); if (LC.own === id) LC.own = ""; if (LC.sh.id === id) LC.sh = { day: "", id: "" };
  if (u.main || playing) { var next = PAYLOAD.type ? "default" : (LC.lib.concat(lcBaked()).filter(function (x) { return lcCanPlay(x.id); })[0] || {}).id; if (next) { if (LC.shuffle !== "off" && next !== "default") LC.own = next; injector.setDefault(next); } else lcNothing(); }
  lcFill(); lcSave(); lcPing();
}
function lcNothing() { injector._homeDefId = ""; defSave(""); injector.baseP = injector._bakedP; injector.setPayload(injector._bakedP); injector._curKey = lwKeyOf(injector._bakedP); try { injector._unhideAll(); } catch (e) { } }
// Where the cursor goes when its wallpaper leaves the grid: the one that takes its place, else the last. Steam would drop it.
function lcNear(id, ev) {
  var el = null; try { var t = ev && (ev.currentTarget || ev.target); el = t && t.closest ? t.closest("[data-lwid]") : null; } catch (e) { }
  if (!el) collectDocs().some(function (d) { el = d.querySelector('[data-lwid="' + id + '"].gpfocus'); return !!el; }); if (!el || !el.parentElement) return function () { };
  var grid = el.parentElement, i = Array.prototype.indexOf.call(grid.children, el);
  return function (ms) { (lcWin().setTimeout || setTimeout)(function () { try { if (el.isConnected || !grid.isConnected) return; var n = grid.children[Math.min(i, grid.children.length - 1)]; if (n) n.focus(); } catch (e) { } }, ms); };
}
function lcAskRemove(id, ev) {
  var near = lcNear(id, ev), u = lcUses(id), name = lcName(id) || id; if (!u.main && !u.games.length) { lcRemove(id); near(80); lcToast("Removed from your library", name); return; }
  var n = u.games.length, where = [u.main ? "your main wallpaper" : "", n ? "the wallpaper for " + (n === 1 ? (appName(u.games[0]) || "one game") : n + " games") : ""].filter(Boolean).join(" and ");
  DFL.showModal(J(DFL.ConfirmModal, { strTitle: "Remove \u201c" + name + "\u201d?", strDescription: "It is " + where + ". " + (u.main ? "Another one from your library takes over. " : "Your main wallpaper shows there instead. ") + "The wallpaper itself stays in Steam, so you can add it again.", strOKButtonText: "Remove", strCancelButtonText: "Keep", onOK: function () { lcRemove(id); near(400); lcToast("Removed from your library", name); } }));
}

// ---- shuffle: another main wallpaper each day, or each time the device starts or wakes ----
function lcToday() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function lcShuffle(woke) {
  var w = lcWin(); if (LC.shuffle === "off") { if (_lcTimer) { (w.clearInterval || clearInterval)(_lcTimer); _lcTimer = 0; } return; }
  if (!_lcTimer && !_lcOff) { _lcTick = Date.now(); _lcTimer = (w.setInterval || setInterval)(function () { var gap = Date.now() - _lcTick; _lcTick = Date.now(); lcShuffle(gap > 150000); }, 30000); } // the timer stands still while the device sleeps
  if (LW.state !== "ok") return; var have = LC.sh.id && lcCanPlay(LC.sh.id); if (have && (LC.shuffle === "day" ? LC.sh.day === lcToday() : LC.sh.up && !woke)) return;
  var pool = LC.lib.concat(lcBaked()).map(function (x) { return x.id; }).filter(lcCanPlay); if (pool.length < 2) return;
  pool = pool.filter(function (k) { return k !== LC.sh.id; }); LC.sh = { day: lcToday(), id: pool[Math.floor(Math.random() * pool.length)], up: 1 }; lwLog("shuffle -> " + LC.sh.id); injector.setDefault(LC.sh.id); lcSave(); lcPing();
}
function lcSetShuffle(v) { if (v === LC.shuffle) return; if (LC.shuffle === "off") LC.own = injector._homeDefId || ""; LC.shuffle = v; if (v === "off") { injector.setDefault(LC.own && lcCanPlay(LC.own) ? LC.own : "default"); LC.sh = { day: "", id: "" }; LC.own = ""; } else LC.sh = { day: "", id: "" }; lcShuffle(true); lcSave(); lcPing(); }

// ---- "a new version is out": asked at most once a day, only when Quick Access is open; nothing is installed ----
var _lcUp = { at: 0, tag: "" };
function lcNewer(a, b) { var p = function (v) { var m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v)); return m ? m.slice(1).map(Number) : null; }, x = p(a), y = p(b); if (!x || !y) return false; for (var i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }
function lcUpdateCheck() {
  if (!LC.upd || Date.now() - _lcUp.at < 864e5) return;
  try { var k = JSON.parse(localStorage.getItem("live-wallpaper.update.v1") || "{}"); if (k.at && Date.now() - k.at < 864e5 && Date.now() >= k.at) { _lcUp = k; return; } } catch (e) { }
  var keep = function (tag) { _lcUp = { at: Date.now(), tag: tag }; try { localStorage.setItem("live-wallpaper.update.v1", JSON.stringify(_lcUp)); } catch (e) { } lcPing(); }; _lcUp.at = Date.now();
  try { fetch("https://api.github.com/repos/seatann-dev/decky-wall/releases/latest", { credentials: "omit", referrerPolicy: "no-referrer" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (r) { keep(String((r && r.tag_name) || "")); }).catch(function () { keep(""); }); } catch (e) { }
}

// ---- screens ----
var LP = { tab: "lib", q: "", sort: "new", n: 60, target: "main", game: "", gname: "", focus: "", prev: "", busy: false, auto: true, first: "" };
var LC_TABS = [["lib", "Library"], ["video", "Videos"], ["web", "Web"], ["scene", "Scenes"]];
// Colours: four looks, picked on the page or in Quick Access. Each is only a set of values for the styles below.
var LC_LOOKS = {
  black: { name: "Black", veil: "linear-gradient(90deg,rgba(0,0,0,.93),rgba(0,0,0,.82))", btn: "#161616", btnt: "#e6e6e6", sel: "#fff", selt: "#000", card: "#0b0b0b", edge: "#2a2a2a", text: "#e6e6e6", cur: "#fff", tag: "rgba(0,0,0,.85)" },
  glass: { name: "Glass", veil: "linear-gradient(90deg,rgba(0,0,0,.42),rgba(0,0,0,.26))", btn: "rgba(0,0,0,.55)", btnt: "#fff", sel: "rgba(255,255,255,.94)", selt: "#000", card: "rgba(0,0,0,.62)", edge: "rgba(255,255,255,.16)", text: "#fff", cur: "#fff", tag: "rgba(0,0,0,.8)" },
  grey: { name: "Grey", veil: "linear-gradient(90deg,rgba(22,22,24,.95),rgba(22,22,24,.86))", btn: "#34343a", btnt: "#f0f0f2", sel: "#d9d9de", selt: "#17171a", card: "#26262b", edge: "#26262b", text: "#ececf0", cur: "#fff", tag: "rgba(18,18,20,.86)" },
  blue: { name: "Steam blue", veil: "linear-gradient(90deg,rgba(14,20,27,.94),rgba(14,20,27,.84))", btn: "#23262e", btnt: "#dcdedf", sel: "#1a9fff", selt: "#fff", card: "#171d25", edge: "#171d25", text: "#dcdedf", cur: "#1a9fff", tag: "rgba(14,20,27,.88)" }
};
function lcLook() { var l = LC_LOOKS[LC.look] || LC_LOOKS.black, v = {}; for (var k in l) if (k !== "name") v["--lw-" + k] = l[k]; return v; }
function lcSetLook(k) { if (!LC_LOOKS.hasOwnProperty(k)) return; LC.look = k; lcSave(); lcPing(); }
// The cursor: Steam's own "div:focus { outline: none }" is stronger than a plain class, hence !important.
var LC_CSS = ".lwp-card{position:relative;border-radius:6px;background:var(--lw-card,#0b0b0b);color:var(--lw-text,#fff);box-shadow:0 0 0 1px var(--lw-edge,#2a2a2a);display:flex;flex-direction:column;scroll-margin:16px 0 28px;transition:transform .12s ease}"
  + ".lwp-card.gpfocus,.lwp-card:hover{outline:4px solid var(--lw-cur,#fff)!important;outline-offset:2px!important;box-shadow:0 0 0 2px #000,0 6px 26px rgba(0,0,0,.7)!important;transform:scale(1.045);z-index:5}"
  + ".lwp-card.gpfocus .lwp-name{background:var(--lw-cur,#fff);color:#000}.lwp-pic{position:relative;width:100%;aspect-ratio:16/9;background:#000;overflow:hidden;border-radius:6px 6px 0 0}"
  + ".lwp-pic img,.lwp-pic video{width:100%;height:100%;object-fit:cover;display:block}.lwp-off{opacity:.5}.lwp-name{padding:7px 9px 8px;font-size:14px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:0 0 6px 6px}"
  + ".lwp-tag{position:absolute;left:6px;bottom:6px;display:flex;gap:4px;flex-wrap:wrap}.lwp-tag span{background:var(--lw-tag,rgba(0,0,0,.85));color:#fff;padding:1px 7px;border-radius:3px;font-size:12px;line-height:17px}.lwp-tag .lwp-on{background:#fff;color:#000;font-weight:700}"
  + ".lwp-bar .DialogButton{min-width:0;width:auto;padding:8px 14px;background:var(--lw-btn,#161616)!important;color:var(--lw-btnt,#fff)!important}.lwp-bar .lwp-sel{background:var(--lw-sel,#fff)!important;color:var(--lw-selt,#000)!important}"
  + ".lwp-bar .DialogButton.gpfocus{background:var(--lw-cur,#fff)!important;color:#000!important;outline:4px solid var(--lw-cur,#fff)!important;outline-offset:2px!important;box-shadow:0 0 0 2px #000!important}.lwp-bar input{background:var(--lw-btn,#161616)!important;color:var(--lw-btnt,#fff)!important}.lwp-bar input:focus{outline:4px solid var(--lw-cur,#fff)!important;outline-offset:2px!important}"
  + ".lwp-hush img,.lwp-hush video{filter:blur(22px) saturate(.5);transform:scale(1.15)}.lwp-qam{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:6px 4px}.lwp-qam .lwp-name{padding:4px 6px 5px;font-size:12px;line-height:15px}.lwp-qam .lwp-tag span{font-size:10px;line-height:14px;padding:0 5px}";
// Button hints, with Steam's own pictures for the controller in use. They stand in the page itself, because some themes hide
// Steam's footer, where hints normally are (Art Hero's "no footer").
function lcPad() {
  var t = 0; try { var S = lcWin().ControllerStore, l = (S && S.GetControllers()) || [], n = S && S.m_nLastValidActiveControllerIndex, c = l.filter(function (x) { return x.nControllerIndex === n; })[0] || l[0]; t = (c && c.eControllerType) || 0; } catch (e) { }
  if (t === 33 || t === 34) return { a: "ps_color_button_x", x: "ps_color_button_square", y: "ps_color_button_triangle", l: "ps4_l1", r: "ps4_r1" };
  if (t === 45 || t === 48) return { a: "ps_button_x", x: "ps_button_square", y: "ps_button_triangle", l: "ps5_l1", r: "ps5_r1" };
  if (t === 41) return { a: "shared_button_b", x: "shared_button_y", y: "shared_button_x", l: "switchpro_l", r: "switchpro_r" };
  if (t === 38 || t === 39 || t === 40 || t === 51) return { a: "shared_button_a", x: "shared_button_x", y: "shared_button_y", l: "switchpro_l", r: "switchpro_r" };
  if (t === 4 || t === 49 || t >= 100) return { a: "shared_button_a", x: "shared_button_x", y: "shared_button_y", l: "sd_l1", r: "sd_r1" }; // Steam Deck and its relatives
  return { a: "shared_color_button_a", x: "shared_color_button_x", y: "shared_color_button_y", l: "xbox_lb", r: "xbox_rb" };
}
function lcHints(list, small) { // list: [["a", "Use"], ["lr", "Tabs"]]
  var pad = lcPad(), px = small ? "18px" : "24px", say = { a: "A", x: "X", y: "Y", l: "LB", r: "RB" };
  var pic = function (k) { return J("img", { key: k, src: "https://steamloopback.host/steaminputglyphs/" + pad[k] + ".svg", alt: say[k], style: { width: px, height: px, display: "block" } }); };
  return J("div", { key: "hints", className: "lwp-hints", style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: small ? "4px 10px" : "6px 16px", fontSize: small ? "12px" : "14px", color: "#fff", textShadow: "0 1px 3px #000,0 0 8px rgba(0,0,0,.7)", whiteSpace: "nowrap", padding: small ? "2px 0" : "0 6px" }, children: list.map(function (h) {
    return J("span", { key: h[0], style: { display: "inline-flex", alignItems: "center", gap: "5px" }, children: h[0].split("").map(pic).concat([J("span", { key: "t", children: h[1] })]) }); }) });
}
function lcClose() { try { DFL.Navigation.CloseSideMenus(); } catch (e) { } }
function lcThumb(id) { var it = LW.items[id], b; if (it && it.prev && LW.media) return LW.media + "/t/" + id + "?v=" + it.added; b = lcBaked().filter(function (x) { return x.id === id; })[0]; return b ? LC_1337 + "wp/" + id + ".jpg" + (b.tv ? "?v=" + b.tv : "") : ""; }
function lcGame() { var id = lwRouteAppId() || (injector.focusAppId ? String(injector.focusAppId) : ""); return { id: id, name: id ? ((id === String(injector.focusAppId) && injector.focusName) || appName(id) || "app " + id) : "" }; }
function lcOpen(tab, target) {
  var g = lcGame(); LP.game = g.id; LP.gname = g.name; LP.auto = true; LP.tab = tab || "lib"; LP.q = ""; LP.target = target === "game" && g.id && settings.perGame !== false ? g.id : "main";
  try { DFL.Navigation.Navigate(LC_ROUTE); } catch (e) { console.error(LOG, e); } lcClose();
}
function lcLibrary() { // your library, newest addition first; entries whose file is gone stay visible so you can remove them
  var seen = {}; return LC.lib.concat(lcBaked()).filter(function (x) { if (seen[x.id]) return false; seen[x.id] = 1; return true; }).map(function (x) { var it = LW.items[x.id]; if (it) return it; var b = lcBaked().filter(function (y) { return y.id === x.id; })[0]; return { id: x.id, name: x.name, type: b ? b.type || "video" : "video", prev: false, added: 0, copy: !!b, no: b || LW.state !== "ok" ? undefined : "gone" }; });
}
function lcView(o) {
  o = o || LP; var all = Object.keys(LW.items).map(function (k) { return LW.items[k]; }), lib = lcLibrary(), scene = function (i) { return i.type === "scene" || !!i.scene; };
  var by = { lib: lib, video: all.filter(function (i) { return i.type === "video" && !i.scene; }), web: all.filter(function (i) { return i.type === "web"; }), scene: all.filter(scene) }, counts = {}; for (var t in by) counts[t] = by[t].length;
  var q = String(o.q || "").trim().toLowerCase(), list = (by[o.tab] || lib).filter(function (i) { return !q || i.name.toLowerCase().indexOf(q) >= 0; });
  if (o.sort === "name") list = list.slice().sort(function (a, b) { return a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1); }); else if (o.tab !== "lib") list = list.slice().sort(function (a, b) { return (b.added || 0) - (a.added || 0) || (a.id < b.id ? -1 : 1); });
  return { state: LW.state, counts: counts, list: list };
}
function lcCurrent(target) { if (target !== "main") { var a = (injector.pg || {})[target]; return a === 0 ? "off" : (a || ""); } return injector._homeDefId || ""; }
var LC_WHY = { scene: "Scenes can\u2019t play inside Steam. Turn this one into a video with the Decky.wall Scene Converter in Desktop Mode; then it plays from here.", format: "Steam can\u2019t play this video format. MP4 and WebM work.", gone: "This wallpaper is no longer on this device: you unsubscribed from it, or its drive isn\u2019t connected. Press X to take it out of your library." };
function lcUse(it, target) {
  if (it.no) { DFL.showModal(J(DFL.ConfirmModal, { strTitle: it.name, strDescription: LC_WHY[it.no] || "It can\u2019t play right now.", strOKButtonText: "OK", bAlertDialog: true })); return; }
  if (!lcPick(it.id, target)) { lcToast("Live Wallpaper", "\u201c" + it.name + "\u201d can\u2019t be used right now."); return; } lcToast(target === "main" ? "Main wallpaper" : (appName(target) || LP.gname || "This game"), it.name);
}
function lcToggle(it, ev) { if (lcHas(it.id)) lcAskRemove(it.id, ev); else if (it.no) lcUse(it, "main"); else { lcAdd(it.id); lcToast("Added to your library", it.name); } }
function lcMenu(it, ev, game, gname) {
  var M = DFL.MenuItem, out = [], per = game && settings.perGame !== false, own = per ? lcCurrent(game) : "", item = function (t, f) { out.push(J(M, { key: String(out.length), onSelected: f, children: t })); };
  if (!it.no) item("Use as main wallpaper", function () { lcUse(it, "main"); }); if (!it.no && per) item("Use for " + gname, function () { lcUse(it, game); });
  item(lcHas(it.id) ? "Remove from library" : "Add to library", function () { lcToggle(it); });
  if (per && own !== "off") item("Show " + gname + "\u2019s own art", function () { lcAssign(game, "off"); lcPing(); }); if (per && own) item("Back to the main wallpaper for " + gname, function () { lcAssign(game, "default"); lcPing(); });
  if (it.type === "web" && LW.items[it.id] && LP.page) item("Preview", function () { LP.prev = it.id; lcPing(); }); if (it.type === "web" && it.opts) item("Wallpaper options\u2026", function () { DFL.showModal(J(LcOptions, { it: it })); });
  if (/^\d+$/.test(it.id) && it.src !== "folder") item("Open its Workshop page", function () { DFL.Navigation.NavigateToExternalWeb("https://steamcommunity.com/sharedfiles/filedetails/?id=" + it.id); lcClose(); });
  DFL.showContextMenu(J(DFL.Menu, { label: it.name, children: out }), (ev && ev.currentTarget) || lcWin());
}
function lcCard(it, o) { // o: target, onFocus, game, gname
  var cur = lcCurrent(o.target) === it.id, url = lcThumb(it.id), e = lcEntry(it), tags = [], mine = lcHas(it.id);
  if (cur) tags.push(["lwp-on", "In use"]); if (!o.lib && mine) tags.push(["", "\u2713 Library"]); if (it.type === "web") tags.push(["", "Web"]); if (it.scene && o.lib) tags.push(["", "Scene"]); if (it.no) tags.push(["", { scene: "Needs converting", format: "Can\u2019t play", gone: "Gone" }[it.no]]);
  var bad = function (ev) { try { ev.currentTarget.onerror = null; ev.currentTarget.src = lwThumb(it); } catch (x) { } };
  return J(DFL.Focusable, { key: it.id, className: "lwp-card" + (it.no ? " lwp-off" : "") + (LC.blur && it.adult ? " lwp-hush" : ""), noFocusRing: true, "data-lwid": it.id, onActivate: function () { lcUse(it, o.target); }, onGamepadFocus: function () { o.onFocus && o.onFocus(it.id); },
    onSecondaryButton: function (ev) { lcToggle(it, ev); }, onOptionsButton: function (ev) { lcMenu(it, ev, o.game, o.gname); }, onContextMenu: function (ev) { lcMenu(it, ev, o.game, o.gname); },
    onOKActionDescription: it.no ? "Why not?" : "Use", onSecondaryActionDescription: mine ? "Remove" : "Add to library", onOptionsActionDescription: "More",
    children: [J("div", { key: "p", className: "lwp-pic", children: [url ? J("img", { key: "i", src: url, loading: "lazy", decoding: "async", alt: "", onError: bad }) : (e && e.type === "video" ? J("video", { key: "v", src: injector.libItemUrl(e.file) + "#t=1", preload: "metadata", muted: true }) : J("img", { key: "i", src: lwThumb(it), alt: "" })),
      J("div", { key: "t", className: "lwp-tag", children: tags.map(function (t, i) { return J("span", { key: i, className: t[0], children: t[1] }); }) })] }), J("div", { key: "n", className: "lwp-name", children: it.name })] });
}
// Wallpaper Engine keeps colours as "r g b" from 0 to 1; Steam's colour picker speaks HSL.
function lcRgbHsl(v) { var c = String(v || "1 1 1").split(/\s+/).map(Number), r = c[0] || 0, g = c[1] || 0, b = c[2] || 0, x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n, h = 0, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; if (d) h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)]; }
function lcHslRgb(h, s, l) { s /= 100; l /= 100; var f = function (n) { var k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)].map(function (x) { return x.toFixed(4); }).join(" "); }
function LcOptions(props) {
  var st = SP_REACT.useState(null), o = st[0], set = st[1], it = props.it;
  SP_REACT.useEffect(function () { lcCall("wallpaper_options", it.id).then(function (r) { set((r && r.options) || []); }).catch(function () { set([]); }); }, []);
  var put = function (k, v) { set(function (l) { return l.map(function (x) { return x.key === k ? Object.assign({}, x, { value: v }) : x; }); }); }, sorry = function () { lcToast("Live Wallpaper", "Those options could not be saved."); };
  var send = function (vals) { lcCall("wallpaper_options_save", it.id, vals).then(function (ok) { if (!ok) sorry(); return lcLoad(); }).catch(sorry); };
  var rows = !o ? [J(DFL.Spinner, { key: "s", style: { width: "32px", height: "32px" } })] : o.map(function (x) {
    var num = Number(x.value), base = { key: x.key, label: x.text };
    if (x.type === "bool") return J(DFL.ToggleField, Object.assign(base, { checked: x.value === true || x.value === "true", onChange: function (v) { put(x.key, v); } }));
    if (x.type === "slider") return J(DFL.SliderField, Object.assign(base, { value: isFinite(num) ? num : Number(x.min) || 0, min: Number(x.min) || 0, max: Number(x.max) || 100, step: Number(x.step) || 1, showValue: true, onChange: function (v) { put(x.key, v); } }));
    if (x.type === "combo") return J(DFL.DropdownItem, Object.assign(base, { rgOptions: x.options.map(function (c) { return { data: c.value, label: c.label }; }), selectedOption: x.value, onChange: function (c) { put(x.key, c.data); } }));
    if (x.type === "color") { var c = lcRgbHsl(x.value); return J(DFL.Field, Object.assign(base, { children: J(DFL.DialogButton, { style: { minWidth: "120px", display: "flex", alignItems: "center", gap: "8px" }, onClick: function () { DFL.showModal(J(DFL.ColorPickerModal, { title: x.text, defaultH: c[0], defaultS: c[1], defaultL: c[2], defaultA: 1, onConfirm: function (hsla) { var m = String(hsla).match(/[\d.]+/g) || []; if (m.length >= 3) put(x.key, lcHslRgb(Number(m[0]), Number(m[1]), Number(m[2]))); } })); }, children: [J("span", { key: "a", style: { width: "22px", height: "22px", borderRadius: "4px", border: "1px solid #fff", background: "hsl(" + c[0] + "," + c[1] + "%," + c[2] + "%)" } }), J("span", { key: "b", children: "Change" })] }) })); }
    return J(DFL.TextField, Object.assign(base, { value: String(x.value == null ? "" : x.value), onChange: function (e) { put(x.key, e.target.value); } }));
  });
  if (o && !o.length) rows = [J("div", { key: "n", children: "This wallpaper has nothing to change." })];
  return J(DFL.ConfirmModal, { strTitle: it.name, strOKButtonText: "Save", strMiddleButtonText: "Reset", closeModal: props.closeModal, onOK: function () { var v = {}; (o || []).forEach(function (x) { if (x.value !== x.default) v[x.key] = x.value; }); send(v); }, onMiddleButton: function () { send(null); props.closeModal && props.closeModal(); },
    children: J("div", { style: { maxHeight: "52vh", overflowY: "auto", paddingRight: "8px" }, children: rows }) });
}
function LcFolders(props) {
  var st = SP_REACT.useState(LW.folders), list = st[0], set = st[1];
  var change = function (path, add) { return lcCall("wallpaper_folder", path, add).then(function (r) { if (!r || !r.ok) lcToast("Live Wallpaper", (r && r.error) || "That didn\u2019t work."); return lcLoad(); }).then(function () { set(LW.folders); }); };
  return J(DFL.ConfirmModal, { strTitle: "Your own videos", strOKButtonText: "Done", bAlertDialog: true, closeModal: props.closeModal, children: J("div", { children: [
    J("div", { key: "t", style: { marginBottom: "10px" }, children: "MP4 and WebM files in Videos/Decky.wall show up under Videos by themselves. You can add other folders too; nothing in them is changed or copied." })].concat(list.map(function (f) {
      return J(DFL.Field, { key: f.path, label: f.path.split("/").pop(), description: f.path, children: f.added ? J(DFL.DialogButton, { onClick: function () { change(f.path, false); }, children: "Remove" }) : null }); }))
    .concat([J(DFL.DialogButton, { key: "a", onClick: function () { try { api.openFilePicker(1, "/home", false, true).then(function (r) { if (r && (r.realpath || r.path)) change(r.realpath || r.path, true); }).catch(function () { }); } catch (e) { lcToast("Live Wallpaper", "The folder window could not open."); } }, children: "Add a folder\u2026" })]) }) });
}
var lcFocusPing = function () { };
// The focused video plays behind the page after half a second; a web wallpaper only when asked (More > Preview).
function LcPreview() {
  var st = SP_REACT.useState(""), id = st[0], set = st[1], b = SP_REACT.useState(0)[1];
  SP_REACT.useEffect(function () { var t = 0; lcFocusPing = function () { clearTimeout(t); t = setTimeout(function () { set(LP.focus); }, 500); b(function (x) { return x + 1; }); }; var off = lcSub(function () { b(function (x) { return x + 1; }); }); return function () { clearTimeout(t); lcFocusPing = function () { }; off(); LP.prev = ""; }; }, []);
  var it = LW.items[LP.prev || id], e = it && lcEntry(it), full = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", border: 0, pointerEvents: "none" }, kid = null, u = e && injector.libItemUrl(e.file);
  if (e && !gameRunning() && !(LC.blur && it.adult && LP.prev !== it.id)) { if (e.type === "video") kid = J("video", { key: u, src: u, autoPlay: true, muted: true, loop: true, playsInline: true, style: full }); else if (LP.prev === it.id) kid = J("iframe", { key: u, src: u, sandbox: "allow-scripts allow-same-origin", style: full }); }
  return J("div", { style: { position: "absolute", inset: 0, overflow: "hidden", background: "#000", zIndex: 0 }, children: [kid, J("div", { key: "d", style: { position: "absolute", inset: 0, background: LP.prev ? "transparent" : "var(--lw-veil)" } })] });
}
function LcPage() {
  var bump = SP_REACT.useState(0)[1], re = function () { bump(function (x) { return x + 1; }); }, root = SP_REACT.useRef(null);
  // Start on the wallpaper in use, else the first. Steam puts the controller's focus where the browser's focus goes.
  SP_REACT.useEffect(function () { if (!LP.auto || !root.current) return; var t = setTimeout(function () { try { var c = root.current.querySelector('[data-lwid="' + LP.first + '"]') || (LW.state !== "loading" && root.current.querySelector(".lwp-tabs button")); if (c && LP.auto) { LP.auto = false; c.focus(); c.scrollIntoView({ block: "nearest" }); } } catch (e) { } }, 60); return function () { clearTimeout(t); }; });
  SP_REACT.useEffect(function () { LP.page = true; LP.n = 60; lcLoad(); var off = lcSub(re); return function () { LP.page = false; off(); }; }, []);
  var v = lcView(LP), go = function (o) { Object.assign(LP, o); if (o.tab || o.q !== undefined || o.sort) LP.n = 60; re(); }, B = DFL.DialogButton, focus = function (id) { LP.auto = false; LP.focus = id; LP.prev = ""; lcFocusPing(); };
  var step = function (d) { var i = LC_TABS.findIndex(function (t) { return t[0] === LP.tab; }); go({ tab: LC_TABS[(i + d + LC_TABS.length) % LC_TABS.length][0], q: "", auto: true }); };
  var btn = function (id, on, label, f) { return J(B, { key: id, className: on ? "lwp-sel" : "", onClick: f, children: label }); }, row = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", marginBottom: "10px" }, body; LP.first = "";
  if (v.state === "loading" && !v.list.length) body = J("div", { style: { display: "flex", justifyContent: "center", padding: "60px" }, children: J(DFL.Spinner, { style: { width: "48px", height: "48px" } }) });
  else if (v.state === "none" && !v.list.length) body = J(DFL.Field, { label: "Install the latest Live Wallpaper zip", description: "This page needs the plugin itself to be up to date, not only the wallpaper baked from the desktop. Get the zip from the Decky.wall releases page, then install it in Decky: Settings \u2192 Developer \u2192 Install Plugin from ZIP File. (" + LW.err + ")", focusable: true });
  else if (!v.list.length) body = J("div", { children: [J("div", { key: "a", style: { margin: "20px 0", maxWidth: "60ch" }, children: LP.q ? "Nothing matches \u201c" + LP.q + "\u201d." : LP.tab === "lib" ? "Your library is empty. Open Videos, Web or Scenes (R1), then press A to use a wallpaper or X to add it here." : "Nothing here yet. Subscribe to some in Wallpaper Engine\u2019s Workshop, or put MP4 files in Videos/Decky.wall." }),
    LP.q ? J(B, { key: "b", onClick: function () { go({ q: "" }); }, children: "Clear the search" }) : LP.tab === "lib" ? J(B, { key: "b", onClick: function () { go({ tab: "video", auto: true }); }, children: "Open Videos" }) : J(B, { key: "b", onClick: function () { DFL.Navigation.NavigateToExternalWeb("https://steamcommunity.com/app/431960/workshop/"); }, children: "Open the Workshop" })] });
  else { var cu = lcCurrent(LP.target); LP.first = v.list.slice(0, LP.n).some(function (i) { return i.id === cu; }) ? cu : v.list[0].id; body = J(DFL.Focusable, { "flow-children": "grid", style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: "16px" }, children: v.list.slice(0, LP.n).map(function (it) { return lcCard(it, { target: LP.target, onFocus: focus, lib: LP.tab === "lib", game: LP.game, gname: LP.gname }); }) }); }
  return J("div", { ref: root, style: Object.assign({ position: "absolute", inset: 0, overflow: "hidden" }, lcLook()), children: [J("style", { key: "css", children: LC_CSS }), J(LcPreview, { key: "bg" }),
    J(DFL.Focusable, { key: "pg", actionDescriptionMap: { 5: "Previous tab", 6: "Next tab" }, onButtonDown: function (e) { var b = e && e.detail && e.detail.button; if (b === 5) step(-1); else if (b === 6) step(1); }, style: { position: "absolute", inset: "40px 0 40px 0", display: "flex", flexDirection: "column", paddingTop: "16px", zIndex: 1 }, children: [ // tabs, tools and hints stay; only the wallpapers scroll
      J("div", { key: "top", style: { flex: "none", padding: "0 2.4vw" }, children: [
      J(DFL.Focusable, { key: "f", className: "lwp-bar lwp-tabs", "flow-children": "horizontal", style: row, children: LC_TABS.map(function (t) { return btn(t[0], LP.tab === t[0], t[1] + " " + v.counts[t[0]], function () { go({ tab: t[0], q: "" }); }); }) }),
      J(DFL.Focusable, { key: "s", className: "lwp-bar", "flow-children": "horizontal", style: row, children: (LP.game && settings.perGame !== false ? [btn("main", LP.target === "main", "For Home (main)", function () { go({ target: "main" }); }), btn("game", LP.target === LP.game, "For " + LP.gname, function () { go({ target: LP.game }); })] : []).concat([
        J("div", { key: "q", style: { flex: "1 1 200px", maxWidth: "360px" }, children: J(DFL.TextField, { value: LP.q, placeholder: "Search", "aria-label": "Search wallpapers", bShowClearAction: true, onChange: function (e) { go({ q: String((e && e.target && e.target.value) || "") }); } }) }),
        btn("sort", false, LP.sort === "name" ? "Sorted by name" : "Newest first", function () { go({ sort: LP.sort === "name" ? "new" : "name" }); }), btn("re", false, LP.busy ? "Looking\u2026" : "Refresh", function () { if (LP.busy) return; go({ busy: true }); lcLoad().then(function () { go({ busy: false }); }); }),
        btn("lk", false, "Theme: " + (LC_LOOKS[LC.look] || LC_LOOKS.black).name, function () { var k = Object.keys(LC_LOOKS); lcSetLook(k[(k.indexOf(LC.look) + 1) % k.length]); }), btn("bl", LC.blur, "Blur mature previews", function () { LC.blur = !LC.blur; lcSave(); re(); }), btn("fo", false, "Own videos", function () { DFL.showModal(J(LcFolders, {})); }),
        lcHints([["a", "Use"], ["x", LP.tab === "lib" ? "Remove" : "Add to library"], ["y", "More"], ["lr", "Tabs"]])]) })] }),
      J("div", { key: "b", className: "lwp-scroll", style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "8px 2.4vw 30px" }, children: [J("div", { key: "g", children: body }), v.list.length > LP.n ? J(B, { key: "m", style: { marginTop: "16px" }, onClick: function () { go({ n: LP.n + 60 }); }, children: "Show more (" + (v.list.length - LP.n) + ")" }) : null] })] })] });
}
// Quick Access: your whole library, right at the top. A uses, X removes.
function lcPanel(s, defMode, setDefMode) {
  var P = DFL.PanelSectionRow, per = s.perGame !== false, g = lcGame(), forGame = per && !defMode && g.id, target = forGame ? g.id : "main", list = lcLibrary(), out = [], row = function (key, kid) { out.push(J(P, { key: key, children: kid })); };
  if (LC.upd && lcNewer(_lcUp.tag, LC_VERSION)) row("up", J(DFL.ButtonItem, { layout: "below", description: "Your library and settings are kept.", onClick: function () { try { DFL.Navigation.NavigateToExternalWeb("https://github.com/seatann-dev/decky-wall/releases/latest"); } catch (e) { } lcClose(); }, children: "Decky.wall " + _lcUp.tag + " is out" }));
  row("head", J(DFL.Field, { label: "My library \u00b7 " + list.length, focusable: false, description: list.length ? J("div", { children: [lcHints([["a", "Use"], ["x", "Remove"], ["y", "More"]], true), per ? J("div", { key: "for", children: "Choosing for " + (forGame ? g.name : "Home (main)") }) : null] }) : (LW.state === "none" ? "Install the latest plugin zip to choose wallpapers here." : "Empty. Add wallpapers below.") }));
  if (per) row("def", J(DFL.ToggleField, { label: "Set as Home default", description: (defMode ? "Choosing sets your main (Home) wallpaper" : "Choosing is for the focused game"), checked: defMode, onChange: setDefMode }));
  if (list.length) row("grid", J(DFL.Focusable, { className: "lwp-qam", style: lcLook(), "flow-children": "grid", children: list.map(function (it) { return lcCard(it, { target: target, lib: true, game: g.id, gname: g.name }); }) }));
  row("css", J("style", { children: LC_CSS }));
  if (forGame) { var own = lcCurrent(g.id); if (own) row("dflt", J(DFL.ButtonItem, { layout: "below", onClick: function () { lcAssign(g.id, "default"); lcPing(); }, children: s.allGames === false ? "Default (game art)" : "Back to the main wallpaper" })); if (own !== "off" && s.allGames !== false) row("off", J(DFL.ButtonItem, { layout: "below", onClick: function () { lcAssign(g.id, "off"); lcPing(); }, children: "Off (show game art)" })); }
  else if (PAYLOAD.type) row("baked", J(DFL.ButtonItem, { layout: "below", onClick: function () { lcPick("baked", "main"); }, children: (injector._homeDefId ? "" : "\u2713 ") + "From the desktop" + (PAYLOAD.title ? ": " + PAYLOAD.title : "") }));
  row("open", J(DFL.ButtonItem, { layout: "below", description: "Library, Videos, Web and Scenes, full screen", onClick: function () { lcOpen(list.length ? "lib" : "video", forGame ? "game" : "main"); }, children: "Choose wallpaper" }));
  return out;
}
function lcMore() { // at the bottom of the panel
  var P = DFL.PanelSectionRow; return [J(P, { key: "sh", children: J(DFL.DropdownItem, { label: "Shuffle my library", description: LC.shuffle !== "off" && lcLibrary().length < 2 ? "Add at least two wallpapers first" : undefined, rgOptions: [{ data: "off", label: "Off" }, { data: "day", label: "Every day" }, { data: "wake", label: "Each time it wakes" }], selectedOption: LC.shuffle, onChange: function (o) { lcSetShuffle(o.data); } }) }),
    J(P, { key: "look", children: J(DFL.DropdownItem, { label: "Theme of this page", rgOptions: Object.keys(LC_LOOKS).map(function (k) { return { data: k, label: LC_LOOKS[k].name }; }), selectedOption: LC.look, onChange: function (o) { lcSetLook(o.data); } }) }),
    J(P, { key: "upd", children: J(DFL.ToggleField, { label: "Tell me about new versions", description: "Asks GitHub once a day when you open this panel. Never installs anything.", checked: LC.upd, onChange: function (v) { LC.upd = v; lcSave(); lcPing(); } }) })];
}
function lcRegister() { globalThis.__LW_PAGE = LcPage; try { api.routerHook.addRoute(LC_ROUTE, function () { return J(globalThis.__LW_PAGE, {}); }, { exact: true }); } catch (e) { console.error(LOG, "chooser page", e); } } // Decky keeps a page's first component: always hand over to the newest
function lcUnregister() { _lcOff = true; try { api.routerHook.removeRoute(LC_ROUTE); } catch (e) { } try { if (_lcTimer) (lcWin().clearInterval || clearInterval)(_lcTimer); _lcTimer = 0; } catch (e) { } }
// ==== end of the chooser ====
