// v3.2.2: the wallpaper shows on Home only, never on a game's detail page (/library/app/<id>)
const { makeEnv, sleep } = require("./harness"); const ENGINE = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
const R = (el, W, H, T) => { T = T || 0; el.getBoundingClientRect = () => ({ width: W, height: H, left: 0, top: T, right: W, bottom: T + H }); };
async function setup(via) {
  const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default_x.mp4?v=1" });
  await sleep(40); const { w } = env; const d = w.document; const inj = env.T.inj(); inj.stop(); inj.running = true; inj._noCandN = 0;
  const route = { p: "/library/home" };
  const loc = { get pathname() { return route.p; } };
  if (via === "history") w.DFL.Router.WindowStore = { GamepadUIMainWindowInstance: { m_history: { location: loc } } };
  if (via === "window") w.DFL.Router.WindowStore = { GamepadUIMainWindowInstance: { BrowserWindow: { location: { get pathname() { return "/routes" + route.p; } } } } };
  if (via === "sp") w.DFL.findSP = () => ({ location: { get pathname() { return "/routes" + route.p; } }, document: null });
  const hero = d.createElement("img"); hero.src = "https://steamloopback.host/assets/1091500/library_hero.jpg"; R(hero, w.innerWidth, w.innerHeight * 0.6); d.body.appendChild(hero);
  let cands = [{ el: hero, doc: d, win: w, isImg: true, area: 1 }]; inj.candidates = () => cands;
  return { env, w, d, inj, route, hero, setC: (c) => (cands = c) };
}
(async () => {
  for (const via of ["history", "window", "sp"]) {
    const { w, d, inj, route, hero } = await setup(via);
    inj.tick();
    ok(inj.mounts.length === 1, via + ": Home → wallpaper mounted");
    ok(d.documentElement.classList.contains("lw-kill-hero"), via + ": Home → Steam hero art hidden");
    const M = inj.mounts[0] && inj.mounts[0].media, W = inj.mounts[0] && inj.mounts[0].wrap;
    route.p = "/library/app/1091500"; inj.tick();
    ok(inj.mounts.length === 0, via + ": game page → wallpaper taken down");
    ok(W && !W.isConnected, via + ": game page → wrap removed from DOM");
    ok(!d.documentElement.classList.contains("lw-kill-hero"), via + ": game page → Steam's hero art visible again");
    ok(!hero.classList.contains("lw-hero-hide"), via + ": game page → hero img un-hidden");
    for (let i = 0; i < 6; i++) inj.tick();
    ok(inj.mounts.length === 0, via + ": stays off while on the game page (6 ticks, hero candidate present)");
    route.p = "/library/home"; inj.tick();
    ok(inj.mounts.length === 1, via + ": back to Home → wallpaper returns");
    ok(inj.mounts[0] && inj.mounts[0].media === M, via + ": back to Home quickly → same video reused (no restart)");
    ok(d.documentElement.classList.contains("lw-kill-hero"), via + ": back to Home → hero hidden again");
    route.p = "/library/app/1091500/achievements"; inj.tick();
    ok(inj.mounts.length === 0, via + ": game sub-page (achievements) → also off");
    inj.stop();
  }
  // game page with NO hero ever seen: the cold-entry fallback must not fire there
  { const { inj, route, setC, d, w } = await setup("history");
    route.p = "/library/app/1091500"; setC([]);
    const page = d.createElement("div"), cap = d.createElement("div"); R(page, w.innerWidth, w.innerHeight); R(cap, 200, 120); cap.tabIndex = 0; cap["__reactProps$t"] = { appid: 3563938354 }; page.appendChild(cap); d.body.appendChild(page); cap.focus();
    for (let i = 0; i < 6; i++) inj.tick();
    ok(inj.mounts.length === 0, "game page, no hero: cold-entry fallback does not mount there");
    route.p = "/library/home"; for (let i = 0; i < 4; i++) inj.tick();
    ok(inj.mounts.length === 1 && inj.mounts[0].fallback === true, "then Home with no hero: fallback still works");
    inj.stop(); }
  // Steam gives no route info at all → exactly the old behaviour (mounts)
  { const { inj } = await setup("none"); inj.tick(); ok(inj.mounts.length === 1, "no route info → old behaviour (wallpaper mounts)"); inj.stop(); }
  // the Library tab and other non-game pages are untouched
  { const { inj, route } = await setup("history"); route.p = "/library"; inj.tick(); ok(inj.mounts.length === 1, "/library (not a game page) → unchanged"); inj.stop(); }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + ENGINE + "]"); process.exit(fail ? 1 : 0);
})();
