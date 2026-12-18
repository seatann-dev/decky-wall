// v3.2.5: QAM "Wallpaper on game pages". OFF (default) = v3.2.4 behaviour (covered by apppage.test.js).
// ON = a game's page (/library/app/<id>) behaves like Home: the wallpaper mounts on that page's hero art.
// (Rebuilt 2026-12-18 from the v3.2.5 session after the cloud workspace reset.)
const { makeEnv, sleep } = require("./harness"); const ENGINE = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
const VID = "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default_x.mp4?v=1";
const R = (el, W, H) => { el.getBoundingClientRect = () => ({ width: W, height: H, left: 0, top: 0, right: W, bottom: H }); };
async function setup(file) {
  const route = { p: "/library/home" };
  const env = makeEnv(ENGINE, { file: file === undefined ? null : file, head: b64({ type: "video", title: "t" }), media: VID,
    before(w) { w.DFL.Router.WindowStore = { GamepadUIMainWindowInstance: { m_history: { location: { get pathname() { return route.p; } } } } }; } });
  await sleep(60); const { w } = env; const d = w.document; const inj = env.T.inj(); inj.stop(); inj.running = true; inj._noCandN = 0;
  const mk = (kind, hf) => { const h = d.createElement("img"); h.src = "https://steamloopback.host/assets/1091500/library_hero.jpg"; h.dataset.k = kind; R(h, w.innerWidth, Math.round(w.innerHeight * hf)); return h; };
  const homeHero = mk("home", 0.6), appHero = mk("app", 360 / 844); d.body.appendChild(homeHero);
  // REAL candidates() (no stub) — a stub hid the v3.2.5-test1 bug (game-page art is only ~43% tall on the Ally)
  const go = (p) => { route.p = p; if (p.indexOf("/library/app/") === 0) { homeHero.remove(); d.body.appendChild(appHero); } else { appHero.remove(); d.body.appendChild(homeHero); } };
  return { env, w, d, inj, route, homeHero, appHero, go, noHero: () => { inj.candidates = () => []; } };
}
(async () => {
  // ---- setting ON ----
  { const { env, d, inj, go, homeHero, appHero } = await setup(); env.T.apply({ gamePage: true }); await sleep(10);
    ok(inj.gamePageOn === true, "QAM switch reaches the engine (gamePageOn=" + inj.gamePageOn + ")");
    inj.tick(); ok(inj.mounts.length === 1 && inj.mounts[0].el === homeHero, "ON: Home → wallpaper on Home hero");
    const M = inj.mounts[0] && inj.mounts[0].media;
    go("/library/app/1091500"); inj.tick(); inj.tick();
    ok(inj.mounts.length === 1, "ON: game page → wallpaper shown (" + inj.mounts.length + " mounts)");
    ok(inj.mounts[0] && inj.mounts[0].el === appHero, "ON: game page → mounted on the game page's hero");
    ok(inj.mounts[0] && inj.mounts[0].media === M, "ON: game page → same video, no restart");
    ok(d.documentElement.classList.contains("lw-kill-hero"), "ON: game page → Steam's hero art hidden under the wallpaper");
    ok(!inj._onApp, "ON: not in 'hidden on game page' state");
    for (let i = 0; i < 6; i++) inj.tick(); ok(inj.mounts.length === 1, "ON: stays up on the game page (6 ticks)");
    go("/library/home"); inj.tick(); inj.tick();
    ok(inj.mounts.length === 1 && inj.mounts[0].el === homeHero && inj.mounts[0].media === M, "ON: back to Home → same video on Home hero");
    // switch OFF while standing on a game page → taken down at once; ON again → back
    go("/library/app/1091500"); inj.tick(); env.T.apply({ gamePage: false }); inj.tick();
    ok(inj.mounts.length === 0 && !d.documentElement.classList.contains("lw-kill-hero"), "switch OFF on a game page → wallpaper off, game art visible");
    env.T.apply({ gamePage: true }); inj.tick(); inj.tick();
    ok(inj.mounts.length === 1 && inj.mounts[0].el === appHero, "switch ON again on the game page → wallpaper back");
    inj.stop(); }
  { const { env, d, w, inj, go, appHero } = await setup(); env.T.apply({ gamePage: true }); await sleep(10);
    go("/library/app/1091500"); appHero.src = "https://steamloopback.host/assets/999/library_hero.jpg"; inj.tick(); inj.tick();
    ok(inj.mounts.length === 0, "ON, game page: short art of ANOTHER game is not used");
    go("/library/home"); const short = d.createElement("img"); short.src = "https://steamloopback.host/assets/1091500/library_hero.jpg"; R(short, w.innerWidth, Math.round(w.innerHeight * 0.43)); d.querySelectorAll("img[data-k]").forEach((e) => e.remove()); d.body.appendChild(short); inj.tick(); inj.tick();
    ok(!inj.mounts.some((m) => m.el === short), "Home: short art still ignored (Home rule unchanged)");
    inj.stop(); }
  // v3.2.5-test3: "Game page position" (object-position Y), Home zoom/offsets not used on the game page
  { const { env, inj, go } = await setup(); env.T.apply({ gamePage: true, zoom: 150, offx: 10, offy: -10 }); await sleep(10);
    inj.tick(); const v = inj.mounts[0] && inj.mounts[0].media;
    ok(v && /scale\(1\.500\)/.test(v.style.transform) && v.style.objectPosition === "", "Home: Home zoom/position used, no game-page crop");
    go("/library/app/1091500"); inj.tick(); inj.tick(); const g = inj.mounts[0] && inj.mounts[0].media;
    ok(g && g.style.objectPosition === "50% 50%", "game page: default position = middle (" + (g && g.style.objectPosition) + ")");
    ok(g && !/scale\(1\.5/.test(g.style.transform) && !/translate\(10%/.test(g.style.transform), "game page: Home zoom/position NOT applied (" + (g && g.style.transform) + ")");
    env.T.apply({ gpY: 0 }); ok(g.style.objectPosition === "50% 0%", "slider 0 → top, live (" + g.style.objectPosition + ")");
    env.T.apply({ gpY: 100 }); ok(g.style.objectPosition === "50% 100%", "slider 100 → bottom, live");
    ok(inj.mounts[0] && inj.mounts[0].media === g, "moving the slider does not restart the video");
    go("/library/home"); inj.tick(); inj.tick(); const h = inj.mounts[0] && inj.mounts[0].media;
    ok(h && h.style.objectPosition === "" && /scale\(1\.500\)/.test(h.style.transform), "back on Home: Home look again, game-page crop cleared");
    ok(env.T.lwCleanSettings({ gpY: 30 }).gpY === 30, "game page position survives a restart (whitelist)");
    inj.stop(); }
  { const file = JSON.stringify({ ver: 1, settings: { gamePage: true, gpY: 20 }, pg: {}, def: "" });
    const { env, inj } = await setup(file); await sleep(200); const t = JSON.stringify(env.T.Content());
    ok(t.indexOf("Game page position") > 0, "QAM: slider shown when switch is on"); ok(env.T.settings().gpY === 20, "saved position restored (" + env.T.settings().gpY + ")");
    inj.stop(); }
  // v3.2.5-test4: per-game game page position (falls back to the default)
  { const { env, inj, go, route, appHero } = await setup(); env.T.apply({ gamePage: true, gpY: 50, gpPg: { "1091500": 0 } }); await sleep(10);
    go("/library/app/1091500"); inj.tick(); inj.tick(); const g = inj.mounts[0] && inj.mounts[0].media;
    ok(g && g.style.objectPosition === "50% 0%", "game with its own position uses it (" + (g && g.style.objectPosition) + ")");
    env.T.apply({ gpY: 80 }); ok(g.style.objectPosition === "50% 0%", "changing the default does not touch a game with its own");
    route.p = "/library/app/2222"; appHero.src = "https://steamloopback.host/assets/2222/library_hero.jpg"; inj.focusAppId = "2222"; inj.tick(); inj.tick();
    const g2 = inj.mounts[0] && inj.mounts[0].media; ok(g2 && g2.style.objectPosition === "50% 80%", "other game without its own uses the default (" + (g2 && g2.style.objectPosition) + ")");
    env.T.apply({ gpPg: { "1091500": 0, "2222": 30 } }); ok(g2.style.objectPosition === "50% 30%", "saving one for that game applies live");
    env.T.apply({ gpPg: { "1091500": 0 } }); ok(g2.style.objectPosition === "50% 80%", "'Use default for this game' → back to default");
    const c = env.T.lwCleanSettings({ gpPg: { "123": 30, "x": 5, "9": "abc", "77": 150 } });
    ok(JSON.stringify(c.gpPg) === JSON.stringify({ "123": 30, "77": 100 }), "restore keeps only valid per-game positions (" + JSON.stringify(c.gpPg) + ")");
    inj.stop(); }
  { const file = JSON.stringify({ ver: 1, settings: { gamePage: true, gpY: 40, gpPg: { "1091500": 10 } }, pg: {}, def: "" });
    const { env, inj, go } = await setup(file); await sleep(200);
    ok(JSON.stringify(env.T.settings().gpPg) === JSON.stringify({ "1091500": 10 }), "per-game positions survive a restart");
    go("/library/app/1091500"); inj.tick(); inj.tick(); const t = JSON.stringify(env.T.Content());
    ok(t.indexOf("Game page position: ") > 0 && t.indexOf("Game page position: default") > 0, "QAM on a game page: this-game slider + default slider");
    ok(t.indexOf("Use default for this game") > 0, "QAM: reset button when the game has its own");
    const g = inj.mounts[0] && inj.mounts[0].media; ok(g && g.style.objectPosition === "50% 10%", "after restart the game's own position is used");
    inj.stop(); }
  // ON, game page without any hero: the full-screen cold-entry fallback must NOT cover the page
  { const { env, inj, go, noHero, d, w } = await setup(); env.T.apply({ gamePage: true }); await sleep(10);
    // a focused tile inside a full-screen page = exactly what the fallback would grab
    const page = d.createElement("div"), cap = d.createElement("div"); R(page, w.innerWidth, w.innerHeight); R(cap, 200, 120); cap.tabIndex = 0; cap["__reactProps$t"] = { appid: 3563938354 }; page.appendChild(cap); d.body.appendChild(page); cap.focus();
    ok(!!inj._fallbackTarget(), "(setup) a fallback target exists, so the guard is really tested");
    go("/library/app/1091500"); noHero(); for (let i = 0; i < 6; i++) inj.tick();
    ok(inj.mounts.length === 0, "ON, game page with no hero → no full-screen fallback");
    go("/library/home"); for (let i = 0; i < 4; i++) inj.tick();
    ok(inj.mounts.length === 1 && inj.mounts[0].fallback === true, "then Home with no hero → fallback still works");
    inj.stop(); }
  // default stays OFF (Sea's choice) and the setting survives a restart
  { const { env, inj, go } = await setup(); inj.tick(); go("/library/app/1091500"); inj.tick();
    ok(inj.gamePageOn !== true && inj.mounts.length === 0, "default OFF: game page shows game art");
    ok(env.T.lwCleanSettings({ gamePage: true }).gamePage === true, "saved setting is kept on restore (whitelist)");
    const t = JSON.stringify(env.T.Content()); ok(t.indexOf("Wallpaper on game pages") > 0, "QAM shows 'Wallpaper on game pages'"); ok(t.indexOf("Game page position") < 0, "QAM: position slider hidden while the switch is off");
    inj.stop(); }
  { const file = JSON.stringify({ ver: 1, settings: { gamePage: true }, pg: {}, def: "" });
    const { inj, go } = await setup(file); await sleep(200);
    ok(inj.gamePageOn === true, "restart with gamePage saved ON → engine ON (" + inj.gamePageOn + ")");
    inj.tick(); go("/library/app/1091500"); inj.tick(); inj.tick(); ok(inj.mounts.length === 1, "restart ON → wallpaper on game page");
    inj.stop(); }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + ENGINE + "]"); process.exit(fail ? 1 : 0);
})();
