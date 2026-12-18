// v3.2.6 engine fixes (AUDIT-v3.2.5.md E1-E15). Every check here failed on v3.2.5.
const { makeEnv, sleep } = require("./harness"); const ENGINE = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
const VID = "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default_x.mp4?v=1";
const R = (el, W, H) => { el.getBoundingClientRect = () => ({ width: W, height: H, left: 0, top: 0, right: W, bottom: H }); };
// real timers, but counted: which intervals are alive and at what period
function timers(w) { const live = new Map(); const si = w.setInterval.bind(w), ci = w.clearInterval.bind(w);
  w.setInterval = (f, ms) => { const id = si(f, ms); live.set(id, ms); return id; }; w.clearInterval = (id) => { live.delete(id); ci(id); };
  return live; }
const route = { p: "/library/home" };
function env(opts) { let live; const e = makeEnv(ENGINE, Object.assign({ file: null, head: b64({ type: "video", title: "t" }), media: VID,
    before(w) { live = timers(w); w.DFL.Router.WindowStore = { GamepadUIMainWindowInstance: { m_history: { location: { get pathname() { return route.p; } } } } }; } }, opts || {}));
  e.live = live; return e; }
(async () => {
  // E1: one tick timer, one focus timer — also after Enabled off/on, and none after stop
  { const e = env(); await sleep(80); const inj = e.T.inj(); const per = () => [...e.live.values()].sort((a, b) => a - b).join(",");
    const ticks = () => [...e.live.values()].filter((ms) => ms === 600 || ms === 900 || ms === 1500).length;
    ok(ticks() === 1, "E1 boot: exactly 1 tick timer (" + per() + ")");
    for (let i = 0; i < 3; i++) { inj.stop(); inj.start(); } ok(ticks() === 1, "E1 Enabled off/on x3: still 1 tick timer (" + per() + ")");
    inj.stop(); ok(e.live.size === 0, "E1 stop: no timers left (" + per() + ")");
    inj.start(); ok([...e.live.values()].includes(1000) && ![...e.live.values()].includes(150), "E4 focus safety poll is 1 s, not 150 ms (" + per() + ")");
    inj.stop(); }
  // E2/E7: off Home (no big <img>) the full-page scan runs at most once per 2 s, not every tick
  { const e = env(); await sleep(80); const inj = e.T.inj(); inj.stop(); inj.running = true; const d = e.w.document;
    for (let i = 0; i < 200; i++) { const x = d.createElement("div"); R(x, 100, 40); d.body.appendChild(x); }
    let full = 0; const qsa = d.querySelectorAll.bind(d); d.querySelectorAll = (s) => { if (s === "*") full++; return qsa(s); };
    route.p = "/library"; for (let i = 0; i < 10; i++) inj.tick();
    ok(full <= 1, "E2 10 ticks off Home → full-page scans: " + full + " (was 10+)");
    const hero = d.createElement("img"); hero.src = "https://steamloopback.host/assets/570/library_hero.jpg"; R(hero, e.w.innerWidth, e.w.innerHeight * 0.6); d.body.appendChild(hero);
    route.p = "/library/home"; inj.tick(); ok(inj.mounts.length === 1, "E2 a real <img> hero is still found at once (throttle never delays it)");
    inj.stop(); }
  // E3: the synthetic resize only before the first hero was ever seen
  { const e = env(); await sleep(80); const inj = e.T.inj(); inj.stop(); inj.running = true; let rs = 0; e.w.addEventListener("resize", () => rs++);
    inj._everHero = true; inj.candidates = () => []; for (let i = 0; i < 6; i++) inj.tick();
    ok(rs === 0, "E3 after a hero was seen, leaving Home sends no fake resizes (" + rs + ")"); inj.stop(); }
  // E4: the focusin hook is re-added when Steam swaps its main document
  { const e = env(); await sleep(80); const inj = e.T.inj(); const { JSDOM } = require("jsdom");
    const d1 = new JSDOM("<body></body>").window.document, d2 = new JSDOM("<body></body>").window.document;
    e.w.DFL.Router.WindowStore = { GamepadUIMainWindowInstance: { BrowserWindow: { document: d1 }, m_history: { location: { pathname: "/library/home" } } } };
    inj._fiDoc = null; inj.focusScan(); ok(inj._fiDoc === d1, "E4 hooked to the main document");
    e.w.DFL.Router.WindowStore.GamepadUIMainWindowInstance.BrowserWindow.document = d2; inj.focusScan();
    ok(inj._fiDoc === d2, "E4 Steam swapped its document → hook moved to the new one"); inj.stop(); }
  // E5: _rehome looks only at <img> of the focused game (no generic candidate scan)
  { const e = env(); await sleep(80); const inj = e.T.inj(); inj.stop(); inj.running = true; const d = e.w.document; route.p = "/library/home";
    const h1 = d.createElement("img"); h1.src = "https://steamloopback.host/assets/570/library_hero.jpg"; R(h1, e.w.innerWidth, e.w.innerHeight * 0.6); d.body.appendChild(h1);
    inj.focusAppId = "570"; inj.tick(); const sels = []; const qsa = d.querySelectorAll.bind(d); d.querySelectorAll = (s) => { sels.push(s); return qsa(s); };
    inj.focusAppId = "730"; inj._rehome();
    const scans = sels.filter((s) => s !== "iframe"); /* collectDocs looks up iframes, not a scan */
    ok(scans.length > 0 && scans.every((s) => s === 'img[src*="730"]'), "E5 rehome miss → only img[src*=730] queried (" + [...new Set(scans)].join(" | ") + ")");
    const h2 = d.createElement("img"); h2.src = "https://steamloopback.host/assets/730/library_hero.jpg"; R(h2, e.w.innerWidth, e.w.innerHeight * 0.6); d.body.appendChild(h2);
    const v = inj.mounts[0] && inj.mounts[0].media; inj._rehome();
    ok(inj.mounts[0] && inj.mounts[0].el === h2 && inj.mounts[0].media === v, "E5 new game's hero appears → same video moved onto it");
    inj.stop(); }
  // E10: appid from Steam's /assets/<appid>/ art URLs, also for 1-3 digit appids (CS2 730, Dota 2 570)
  { const e = env(); await sleep(50); const P = e.T.parseAppId;
    ok(P("https://steamloopback.host/assets/730/library_hero.jpg?c=1700000000") === "730", "E10 /assets/730/…?c=<time> → 730, not the timestamp");
    ok(P("https://steamloopback.host/assets/570/library_hero.jpg") === "570", "E10 /assets/570/ → 570");
    ok(P("https://steamloopback.host/assets/1091500/library_hero.jpg?c=1") === "1091500" && P("https://steamloopback.host/assets/librarycache/1091500_library_hero.jpg") === "1091500" && P("https://steamloopback.host/customimages/1234567_hero.png") === "1234567", "E10 the old URL forms still parse the same");
    e.T.inj().stop(); }
  // E8: an old style element from a previous plugin version gets the new CSS
  { const e = env(); await sleep(80); const inj = e.T.inj(); const d = e.w.document; inj.stop(); d.getElementById("lw-bg-style")?.remove();
    const old = d.createElement("style"); old.id = "lw-bg-style"; old.textContent = ".old{}"; d.head.appendChild(old); inj.styled = new WeakSet();
    inj.ensureStyle(d); ok(old.textContent !== ".old{}" && /lw-kill-hero/.test(old.textContent), "E8 stale CSS from the previous version is replaced"); }
  // E9: per-game + Home-default edits made before the backend answered survive hydration
  { let release; const gate = new Promise((r) => (release = r));
    const store = JSON.stringify({ ver: 1, settings: {}, pg: { "111": "wpA" }, def: "wpA" });
    const e = env({ lib: [{ id: "wpA", name: "A", file: "wp/wpA.mp4", type: "video" }, { id: "wpB", name: "B", file: "wp/wpB.mp4", type: "video" }],
      backend: { settings_load: () => gate.then(() => store), settings_save: (b) => { e.saved = b; return Promise.resolve(true); } } });
    await sleep(80); const inj = e.T.inj(); inj.focusAppId = "222"; inj.setAssign("wpB"); inj.setDefault("wpB");
    release(); await sleep(150);
    ok(inj.pg && inj.pg["222"] === "wpB" && inj.pg["111"] === "wpA", "E9 early per-game pick kept and merged with the backend's (" + JSON.stringify(inj.pg) + ")");
    ok(inj._homeDefId === "wpB", "E9 early Home default kept (" + inj._homeDefId + ")");
    const s = e.saved ? JSON.parse(e.saved) : {}; ok(s.pg && s.pg["222"] === "wpB" && s.def === "wpB", "E9 and written to the backend after it answered (" + (e.saved || "nothing saved").slice(0, 80) + ")");
    inj.stop(); }
  // E15: pill off for a new install, a saved choice is kept; debug box only when nothing is baked
  { const e = env(); await sleep(80); ok(e.T.settings().showPill === false, "E15 new install: status pill off"); e.T.inj().stop(); }
  { const e = env({ file: JSON.stringify({ ver: 1, settings: { showPill: true }, pg: {}, def: "" }) }); await sleep(200); ok(e.T.settings().showPill === true, "E15 saved 'pill on' is kept"); e.T.inj().stop(); }
  { const e = env(); route.p = "/library"; await sleep(80); const inj = e.T.inj(); inj.candidates = () => []; await sleep(4700);
    ok(!e.w.document.getElementById("lw-bg-diag"), "E15 baked but away from Home: no debug box"); inj.stop(); route.p = "/library/home"; }
  { const e = env({ head: "__LW_HEAD__" }); await sleep(4700); ok(!!e.w.document.getElementById("lw-bg-diag"), "E15 nothing baked: debug box still explains it"); e.T.inj().stop(); }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + ENGINE + "]"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("CRASH", e); process.exit(2); });
