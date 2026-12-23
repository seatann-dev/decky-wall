// ---- Pick wallpapers in Game Mode (v3.3.0) ----
// A full page (/live-wallpaper) with every wallpaper on this device, plus quick picks in Quick Access.
var J = SP_JSX.jsx, LWP = { tab: "all", q: "", sort: "new", n: 60, target: "main", game: "", gname: "", focus: "", prev: "", busy: false, auto: true };
var LW_TABS = [["all", "All"], ["video", "Videos"], ["web", "Web"], ["scene", "Scenes"], ["fav", "Favourites"]];
var LW_CSS = ".lwp-card{border-radius:6px;overflow:hidden;background:#1a232c;color:#fff;display:flex;flex-direction:column;outline:3px solid transparent;outline-offset:2px;scroll-margin:130px 0 70px}"
  + ".lwp-card.gpfocus,.lwp-card:hover{outline-color:#fff}.lwp-card .lwp-pic{position:relative;width:100%;aspect-ratio:16/9;background:#0e141b;overflow:hidden}"
  + ".lwp-card img,.lwp-card video{width:100%;height:100%;object-fit:cover;display:block}.lwp-off{opacity:.5}.lwp-name{padding:7px 9px 8px;font-size:14px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
  + ".lwp-tag{position:absolute;left:6px;bottom:6px;display:flex;gap:4px;flex-wrap:wrap}.lwp-tag span{background:rgba(0,0,0,.78);padding:1px 7px;border-radius:3px;font-size:12px;line-height:17px}.lwp-tag .lwp-on{background:#fff;color:#000;font-weight:700}"
  + ".lwp-bar .DialogButton{min-width:0;width:auto;padding:8px 14px}.lwp-bar .lwp-sel:not(.gpfocus){background:#dfe7ee!important;color:#0e141b!important}.lwp-hush img,.lwp-hush video{filter:blur(22px) saturate(.5);transform:scale(1.15)}";
function lwSub(f) { _lwSubs.push(f); return function () { _lwSubs = _lwSubs.filter(function (x) { return x !== f; }); }; }
function lwThumbUrl(id) { var it = _lwW.items[id]; return it && it.prev && _lwW.media ? _lwW.media + "/t/" + id + "?v=" + it.added : ""; }
function lwToast(title, body) { try { api.toaster.toast({ title: title, body: body, duration: 3000 }); } catch (e) { } }
function lwClose() { try { DFL.Navigation.CloseSideMenus(); } catch (e) { } }
// The game a choice is about: the page you're on, else the one highlighted on Home.
function lwGame() { var id = lwRouteAppId() || (injector.focusAppId ? String(injector.focusAppId) : ""); return { id: id, name: id ? ((id === String(injector.focusAppId) && injector.focusName) || appName(id) || "app " + id) : "" }; }
function lwOpen(target) {
  var g = lwGame(); LWP.game = g.id; LWP.gname = g.name;
  LWP.auto = true; LWP.target = (target === "game" && LWP.game && settings.perGame !== false) ? LWP.game : "main";
  try { DFL.Navigation.Navigate(LW_ROUTE); } catch (e) { console.error(LOG, e); } lwClose();
}
// The list a tab shows. Scenes that need converting only show under Scenes.
function lwView(o) {
  o = o || LWP; var all = Object.keys(_lwW.items).map(function (k) { return _lwW.items[k]; }), isScene = function (i) { return i.type === "scene" || i.scene; };
  var tests = { all: function (i) { return i.no !== "scene"; }, video: function (i) { return i.type === "video" && !i.scene; }, web: function (i) { return i.type === "web"; }, scene: isScene, fav: function (i) { return _lwFav.indexOf(i.id) >= 0; } };
  var counts = {}; for (var t in tests) counts[t] = all.filter(tests[t]).length;
  var q = String(o.q || "").trim().toLowerCase(), list = all.filter(tests[o.tab] || tests.all).filter(function (i) { return !q || i.name.toLowerCase().indexOf(q) >= 0; });
  list.sort(function (a, b) { return (o.sort === "name" ? 0 : (b.added || 0) - (a.added || 0)) || a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1); });
  return { state: _lwW.state, counts: counts, list: list };
}
function lwCurrent(target) { if (target !== "main") { var a = (injector.pg || {})[target]; return a === 0 ? "off" : (a || ""); } return injector._homeId() || ""; }
// One line for Quick Access: what plays, or why nothing does.
function lwStatus() {
  var f = injector._fail, p = injector.p;
  if (!settings.enabled) return "Off";
  if (f) return "\u201c" + (f.title || "This video") + "\u201d " + (f.again ? "didn\u2019t load. Trying again\u2026" : (f.code === 3 ? "can\u2019t play: Steam can\u2019t read this video." : "can\u2019t play. Its file may be missing, or in a format Steam can\u2019t read.")) + " Steam\u2019s own art shows instead.";
  var main = injector._homeId(), own = injector.pg && injector.focusAppId ? injector.pg[injector.focusAppId] : null, lost = [settings.perGame !== false && typeof own === "string" ? own : "", main].filter(function (i) { return i && !/^(default|home|baked|test|off)$/.test(i) && injector._resolve(i) === undefined; })[0];
  if (lost) return "\u201c" + (lwNameOf(lost) || lost) + "\u201d is gone from this device, so " + (injector.mounts.length ? "your main wallpaper" : "Steam\u2019s own art") + " shows instead.";
  if (!p || !p.type) return lwWait() ? "Looking for wallpapers\u2026" : (_lwW.state === "none" ? "Install the latest plugin zip to pick wallpapers here, or use the selector on the desktop." : ((main || injector.defOff) && settings.perGame !== false ? "This game shows Steam\u2019s own art." : "No wallpaper yet. Choose one below."));
  if (injector.paused) return "Paused while a game runs: " + (p.title || "wallpaper");
  return (injector.mounts.length ? "Playing: " : "Ready: ") + (p.title || (p.type === "web" ? "web wallpaper" : "video"));
}
function lwUse(it, target) {
  if (it.no === "scene") { DFL.showModal(J(DFL.ConfirmModal, { strTitle: it.name, strDescription: "Scenes can\u2019t play inside Steam. Turn this one into a video with the Decky.wall Scene Converter in Desktop Mode; then it plays from here.", strOKButtonText: "OK", bAlertDialog: true })); return; }
  if (it.no) { DFL.showModal(J(DFL.ConfirmModal, { strTitle: it.name, strDescription: "Steam can\u2019t play this video format (" + it.file.split(".").pop() + "). MP4 and WebM work.", strOKButtonText: "OK", bAlertDialog: true })); return; }
  if (!lwPick(it.id, target)) { lwToast("Live Wallpaper", "\u201c" + it.name + "\u201d can\u2019t be used right now."); return; }
  lwToast(target === "main" ? "Main wallpaper" : (LWP.gname || "This game"), it.name);
}
function lwMenu(it, ev) {
  var M = DFL.MenuItem, own = lwCurrent(LWP.game || "-"), out = [];
  if (!it.no) out.push(J(M, { onSelected: function () { lwUse(it, "main"); }, children: "Use as main wallpaper" }));
  if (!it.no && LWP.game && settings.perGame !== false) out.push(J(M, { onSelected: function () { lwUse(it, LWP.game); }, children: "Use for " + LWP.gname }));
  if (LWP.game && own !== "off" && settings.perGame !== false) out.push(J(M, { onSelected: function () { injector.setAssign("off", LWP.game); lwPing(); }, children: "Show " + LWP.gname + "\u2019s own art" }));
  if (LWP.game && own && settings.perGame !== false) out.push(J(M, { onSelected: function () { injector.setAssign("default", LWP.game); lwPing(); }, children: "Back to the main wallpaper for " + LWP.gname }));
  out.push(J(M, { onSelected: function () { lwFav(it.id); }, children: _lwFav.indexOf(it.id) >= 0 ? "Remove from favourites" : "Add to favourites" }));
  if (it.type === "web") out.push(J(M, { onSelected: function () { LWP.prev = it.id; lwPing(); }, children: "Preview" }));
  if (it.type === "web" && it.opts) out.push(J(M, { onSelected: function () { lwOptions(it); }, children: "Wallpaper options\u2026" }));
  if (/^\d+$/.test(it.id)) out.push(J(M, { onSelected: function () { DFL.Navigation.NavigateToExternalWeb("https://steamcommunity.com/sharedfiles/filedetails/?id=" + it.id); }, children: "Open its Workshop page" }));
  DFL.showContextMenu(J(DFL.Menu, { label: it.name, children: out.map(function (x, i) { return Object.assign({}, x, { key: String(i) }); }) }), (ev && ev.currentTarget) || window);
}
// Wallpaper Engine keeps colours as "r g b" from 0 to 1; Steam's colour picker speaks HSL.
function lwRgbHsl(v) { var c = String(v || "1 1 1").split(/\s+/).map(Number), r = c[0] || 0, g = c[1] || 0, b = c[2] || 0, x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n, h = 0, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; if (d) h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)]; }
function lwHslRgb(h, s, l) { s /= 100; l /= 100; var f = function (n) { var k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)].map(function (x) { return x.toFixed(4); }).join(" "); }
function LwOptions(props) {
  var st = SP_REACT.useState(null), o = st[0], set = st[1], it = props.it;
  SP_REACT.useEffect(function () { lwBECall("wallpaper_options", it.id).then(function (r) { set((r && r.options) || []); }).catch(function () { set([]); }); }, []);
  var put = function (k, v) { set(function (l) { return l.map(function (x) { return x.key === k ? Object.assign({}, x, { value: v }) : x; }); }); };
  var send = function (vals) { lwBECall2("wallpaper_options_save", it.id, vals).then(function (ok) { if (!ok) lwToast("Live Wallpaper", "Those options could not be saved."); return lwItemsLoad(); }).catch(function () { lwToast("Live Wallpaper", "Those options could not be saved."); }); };
  var rows = !o ? [J(DFL.Spinner, { key: "s", style: { width: "32px", height: "32px" } })] : o.map(function (x) {
    var num = Number(x.value), base = { key: x.key, label: x.text };
    if (x.type === "bool") return J(DFL.ToggleField, Object.assign(base, { checked: x.value === true || x.value === "true", onChange: function (v) { put(x.key, v); } }));
    if (x.type === "slider") return J(DFL.SliderField, Object.assign(base, { value: isFinite(num) ? num : Number(x.min) || 0, min: Number(x.min) || 0, max: Number(x.max) || 100, step: Number(x.step) || 1, showValue: true, onChange: function (v) { put(x.key, v); } }));
    if (x.type === "combo") return J(DFL.DropdownItem, Object.assign(base, { rgOptions: x.options.map(function (c) { return { data: c.value, label: c.label }; }), selectedOption: x.value, onChange: function (c) { put(x.key, c.data); } }));
    if (x.type === "color") { var c = lwRgbHsl(x.value); return J(DFL.Field, Object.assign(base, { children: J(DFL.DialogButton, { style: { minWidth: "120px", display: "flex", alignItems: "center", gap: "8px" }, onClick: function () { DFL.showModal(J(DFL.ColorPickerModal, { title: x.text, defaultH: c[0], defaultS: c[1], defaultL: c[2], defaultA: 1, onConfirm: function (hsla) { var m = String(hsla).match(/[\d.]+/g) || []; if (m.length >= 3) put(x.key, lwHslRgb(Number(m[0]), Number(m[1]), Number(m[2]))); } })); }, children: [J("span", { key: "a", style: { width: "22px", height: "22px", borderRadius: "4px", border: "1px solid #fff", background: "hsl(" + c[0] + "," + c[1] + "%," + c[2] + "%)" } }), J("span", { key: "b", children: "Change" })] }) })); }
    return J(DFL.TextField, Object.assign(base, { value: String(x.value == null ? "" : x.value), onChange: function (e) { put(x.key, e.target.value); } }));
  });
  if (o && !o.length) rows = [J("div", { key: "n", children: "This wallpaper has nothing to change." })];
  return J(DFL.ConfirmModal, { strTitle: it.name, strOKButtonText: "Save", strMiddleButtonText: "Reset", closeModal: props.closeModal,
    onOK: function () { var v = {}; (o || []).forEach(function (x) { if (x.value !== x.default) v[x.key] = x.value; }); send(v); }, onMiddleButton: function () { send(null); props.closeModal && props.closeModal(); },
    children: J("div", { style: { maxHeight: "52vh", overflowY: "auto", paddingRight: "8px" }, children: rows }) });
}
function lwBECall2(m, a, b) { try { return api.call(m, a, b); } catch (e) { return Promise.reject(e); } }
function lwOptions(it) { DFL.showModal(J(LwOptions, { it: it })); }
function LwFolders(props) {
  var st = SP_REACT.useState(_lwW.folders), list = st[0], set = st[1];
  var change = function (path, add) { return lwBECall2("wallpaper_folder", path, add).then(function (r) { if (!r || !r.ok) lwToast("Live Wallpaper", (r && r.error) || "That didn\u2019t work."); return lwItemsLoad(); }).then(function () { set(_lwW.folders); }); };
  return J(DFL.ConfirmModal, { strTitle: "Your own videos", strOKButtonText: "Done", bAlertDialog: true, closeModal: props.closeModal, children: J("div", { children: [
    J("div", { key: "t", style: { marginBottom: "10px" }, children: "MP4 and WebM files in Videos/Decky.wall show up here by themselves. You can add other folders too; nothing in them is changed or copied." })].concat(list.map(function (f) {
      return J(DFL.Field, { key: f.path, label: f.path.split("/").pop(), description: f.path, children: f.added ? J(DFL.DialogButton, { onClick: function () { change(f.path, false); }, children: "Remove" }) : null }); }))
    .concat([J(DFL.DialogButton, { key: "a", onClick: function () { try { api.openFilePicker(1, "/home", false, true).then(function (r) { if (r && (r.realpath || r.path)) change(r.realpath || r.path, true); }).catch(function () { }); } catch (e) { lwToast("Live Wallpaper", "The folder window could not open."); } }, children: "Add a folder\u2026" })]) }) });
}
function lwCard(it) {
  var cur = lwCurrent(LWP.target) === it.id, url = lwThumbUrl(it.id), p = lwItemPayload(it), tags = [];
  if (cur) tags.push(["lwp-on", LWP.target === "main" ? "Main" : "In use"]); if (_lwFav.indexOf(it.id) >= 0) tags.push(["", "\u2605"]);
  if (it.type === "web") tags.push(["", "Web"]); if (it.scene) tags.push(["", "Scene"]); if (it.no === "scene") tags.push(["", "Needs converting"]); if (it.no === "format") tags.push(["", "Can\u2019t play"]);
  return J(DFL.Focusable, { key: it.id, className: "lwp-card" + (it.no ? " lwp-off" : "") + (settings.blurAdult && it.adult ? " lwp-hush" : ""), noFocusRing: true, "data-lwid": it.id, onActivate: function () { lwUse(it, LWP.target); }, onGamepadFocus: function () { LWP.auto = false; LWP.focus = it.id; LWP.prev = ""; lwFocusPing(); },
    onSecondaryButton: function () { lwFav(it.id); }, onOptionsButton: function (e) { lwMenu(it, e); }, onContextMenu: function (e) { lwMenu(it, e); },
    onOKActionDescription: it.no ? "Why not?" : (LWP.target === "main" ? "Use as main" : "Use for this game"), onSecondaryActionDescription: _lwFav.indexOf(it.id) >= 0 ? "Unfavourite" : "Favourite", onOptionsActionDescription: "Options",
    children: [J("div", { key: "p", className: "lwp-pic", children: [url ? J("img", { key: "i", src: url, loading: "lazy", decoding: "async", alt: "", onError: function (e) { try { e.currentTarget.onerror = null; e.currentTarget.src = lwThumb(it); } catch (x) { } } })
      : (p && p.type === "video" ? J("video", { key: "v", src: p.video + "#t=1", preload: "metadata", muted: true }) : J("img", { key: "i", src: lwThumb(it), alt: "" })),
      J("div", { key: "t", className: "lwp-tag", children: tags.map(function (t, i) { return J("span", { key: i, className: t[0], children: t[1] }); }) })] }), J("div", { key: "n", className: "lwp-name", children: it.name })] });
}
var lwFocusPing = function () { };
// The focused video plays behind the page after half a second; a web wallpaper only when asked (Options > Preview).
function LwPreview() {
  var st = SP_REACT.useState(""), id = st[0], set = st[1], b = SP_REACT.useState(0)[1];
  SP_REACT.useEffect(function () {
    var t = 0; lwFocusPing = function () { clearTimeout(t); t = setTimeout(function () { set(LWP.focus); }, 500); b(function (x) { return x + 1; }); };
    var off = lwSub(function () { b(function (x) { return x + 1; }); }); return function () { clearTimeout(t); lwFocusPing = function () { }; off(); LWP.prev = ""; };
  }, []);
  var it = _lwW.items[LWP.prev || id], p = it && lwItemPayload(it), full = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", border: 0, pointerEvents: "none" }, kid = null;
  if (p && !gameRunning() && !(settings.blurAdult && it.adult && LWP.prev !== it.id)) { if (p.type === "video") kid = J("video", { key: p.video, src: p.video, autoPlay: true, muted: true, loop: true, playsInline: true, style: full }); else if (LWP.prev === it.id) kid = J("iframe", { key: p.url, src: p.url, sandbox: "allow-scripts allow-same-origin", style: full }); }
  return J("div", { style: { position: "absolute", inset: 0, overflow: "hidden", background: "#0e141b", zIndex: 0 }, children: [kid, J("div", { key: "d", style: { position: "absolute", inset: 0, background: LWP.prev ? "transparent" : "linear-gradient(90deg,rgba(14,20,27,.86),rgba(14,20,27,.62))" } })] });
}
function LwPicker() {
  var bump = SP_REACT.useState(0)[1], re = function () { bump(function (x) { return x + 1; }); }, root = SP_REACT.useRef(null);
  // Start on the wallpaper in use (else the first). Steam puts the controller focus where the browser focus goes.
  SP_REACT.useEffect(function () { if (!LWP.auto || !root.current) return; var t = setTimeout(function () { try { var c = root.current.querySelector('[data-lwid="' + LWP.first + '"]'); if (c && LWP.auto) { LWP.auto = false; c.focus(); c.scrollIntoView({ block: "nearest" }); } } catch (e) { } }, 60); return function () { clearTimeout(t); }; });
  SP_REACT.useEffect(function () { LWP.n = 60; lwItemsLoad(); return lwSub(re); }, []);
  var v = lwView(LWP), go = function (o) { Object.assign(LWP, o); if (o.tab || o.q !== undefined || o.sort) LWP.n = 60; re(); }, B = DFL.DialogButton;
  var step = function (d) { var i = LW_TABS.findIndex(function (t) { return t[0] === LWP.tab; }); go({ tab: LW_TABS[(i + d + LW_TABS.length) % LW_TABS.length][0] }); };
  var tab = function (id, on, label, f) { return J(B, { key: id, className: on ? "lwp-sel" : "", onClick: f, children: label }); }, row = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", marginBottom: "10px" }, body;
  if (v.state === "loading") body = J("div", { style: { display: "flex", justifyContent: "center", padding: "60px" }, children: J(DFL.Spinner, { style: { width: "48px", height: "48px" } }) });
  else if (v.state === "none") body = J(DFL.Field, { label: "Install the latest Live Wallpaper zip", description: "This page needs the plugin itself to be up to date, not only the wallpaper baked from the desktop. Get the zip from the Decky.wall releases page, then install it in Decky: Settings \u2192 Developer \u2192 Install Plugin from ZIP File. (" + _lwW.err + ")", focusable: true });
  else if (!v.list.length) body = J("div", { children: [J("div", { key: "a", style: { margin: "20px 0" }, children: LWP.q ? "Nothing matches \u201c" + LWP.q + "\u201d." : LWP.tab === "fav" ? "No favourites yet. Press X on a wallpaper to add it." : "No wallpapers here yet. Subscribe to some in Wallpaper Engine\u2019s Workshop, or put MP4 files in Videos/Decky.wall." }),
    LWP.q ? J(B, { key: "b", onClick: function () { go({ q: "" }); }, children: "Clear the search" }) : J(B, { key: "b", onClick: function () { DFL.Navigation.NavigateToExternalWeb("https://steamcommunity.com/app/431960/workshop/"); }, children: "Open the Workshop" })] });
  else { var cu = lwCurrent(LWP.target); LWP.first = v.list.slice(0, LWP.n).some(function (i) { return i.id === cu; }) ? cu : v.list[0].id; body = J(DFL.Focusable, { "flow-children": "grid", style: { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: "14px" }, children: v.list.slice(0, LWP.n).map(lwCard) }); }
  return J("div", { ref: root, style: { position: "absolute", inset: 0, overflow: "hidden" }, children: [J("style", { key: "css", children: LW_CSS }), J(LwPreview, { key: "bg" }),
    J(DFL.Focusable, { key: "pg", onButtonDown: function (e) { var b = e && e.detail && e.detail.button; if (b === 5) step(-1); else if (b === 6) step(1); }, style: { position: "absolute", inset: "40px 0 40px 0", overflowY: "auto", padding: "18px 2.4vw 30px", zIndex: 1 }, children: [
      J(DFL.Focusable, { key: "h", className: "lwp-bar", "flow-children": "horizontal", style: row, children: [J("div", { key: "t", style: { fontSize: "22px", fontWeight: 700, marginRight: "10px" }, children: "Choose wallpaper" }),
        tab("main", LWP.target === "main", "Main wallpaper", function () { go({ target: "main" }); })].concat(LWP.game && settings.perGame !== false ? [tab("game", LWP.target === LWP.game, "For " + LWP.gname, function () { go({ target: LWP.game }); })] : []) }),
      J(DFL.Focusable, { key: "f", className: "lwp-bar", "flow-children": "horizontal", style: row, children: LW_TABS.map(function (t) { return tab(t[0], LWP.tab === t[0], t[1] + " " + v.counts[t[0]], function () { go({ tab: t[0] }); }); }) }),
      J(DFL.Focusable, { key: "s", className: "lwp-bar", "flow-children": "horizontal", style: row, children: [J("div", { key: "q", style: { flex: "1 1 220px", maxWidth: "420px" }, children: J(DFL.TextField, { value: LWP.q, placeholder: "Search", "aria-label": "Search wallpapers", bShowClearAction: true, onChange: function (e) { go({ q: String((e && e.target && e.target.value) || "") }); } }) }),
        tab("sort", false, LWP.sort === "name" ? "Sorted by name" : "Newest first", function () { go({ sort: LWP.sort === "name" ? "new" : "name" }); }), tab("re", false, LWP.busy ? "Looking\u2026" : "Refresh", function () { if (LWP.busy) return; go({ busy: true }); lwItemsLoad().then(function () { go({ busy: false }); }); }),
        tab("bl", settings.blurAdult === true, "Blur mature previews", function () { apply({ blurAdult: settings.blurAdult !== true }); re(); }), tab("fo", false, "Own videos", function () { DFL.showModal(J(LwFolders, {})); })] }),
      J("div", { key: "b", children: body }), v.list.length > LWP.n ? J(B, { key: "m", style: { marginTop: "16px" }, onClick: function () { go({ n: LWP.n + 60 }); }, children: "Show more (" + (v.list.length - LWP.n) + ")" }) : null] })] });
}
// Quick Access: the button and a few quick picks (favourites first, then what you used last).
function lwQuick() {
  var P = DFL.PanelSectionRow, main = injector._homeId() || "", g = lwGame(), per = settings.perGame !== false && g.id, out = [];
  var row = function (key, props) { return J(P, { key: key, children: J(DFL.ButtonItem, Object.assign({ layout: "below" }, props)) }); };
  out.push(row("lw-choose", { onClick: function () { lwOpen("main"); }, children: "Choose wallpaper" }));
  if (per) out.push(row("lw-choose-game", { onClick: function () { lwOpen("game"); }, children: "Choose for " + g.name }));
  var ids = lwIds(_lwFav.concat(_lwRecent, (injector.lib || []).map(function (x) { return x.id; })), 600).filter(lwCanPlay).slice(0, 8);
  if (PAYLOAD.type && (main || ids.length)) ids.push("");
  ids.forEach(function (id) {
    var lib = (injector.lib || []).filter(function (x) { return x.id === id; })[0], name = id ? lwNameOf(id) : "From the desktop" + (PAYLOAD.title ? ": " + PAYLOAD.title : ""), it = { id: id || "baked", name: name };
    var src = !id ? lwThumb(it) : (lwThumbUrl(id) || (lib ? injector.libItemUrl("wp/" + id + ".jpg" + (lib.tv ? "?v=" + lib.tv : "")) : lwThumb(it)));
    out.push(row("lw-q-" + (id || "baked"), { onClick: function () { lwPick(id || "baked", "main"); }, children: J("div", { style: { display: "flex", alignItems: "center", gap: "10px" }, children: [
      J("img", { key: "i", src: src, alt: "", onError: function (e) { try { e.currentTarget.onerror = null; e.currentTarget.src = lwThumb(it); } catch (x) { } }, style: { width: "72px", height: "40px", objectFit: "cover", borderRadius: "4px", flex: "0 0 auto" } }),
      J("span", { key: "n", style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: (id === main || (!id && main === "baked") ? "\u2713 " : "") + name })] }) }));
  });
  out.push(J(P, { key: "lw-shuffle", children: J(DFL.DropdownItem, { label: "Shuffle the main wallpaper", description: lwShuffleOn() ? (_lwFav.length > 1 ? "From your favourites" : "From all your videos. Mark two or more favourites to choose which.") : undefined, rgOptions: [{ data: "off", label: "Off" }, { data: "day", label: "Every day" }, { data: "wake", label: "Each time it wakes" }], selectedOption: settings.shuffle || "off", onChange: function (o) { apply({ shuffle: o.data }); lwPing(); } }) }));
  return out;
}
