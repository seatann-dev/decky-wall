// v3.2.2: "Wallpaper on all games" OFF = only games you picked get a wallpaper; everything else shows game art.
const { makeEnv, sleep } = require("./harness"); const ENGINE = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
const VID = "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default_x.mp4?v=1";
const LIB = [{ id: "wpA", name: "Koi", file: "wp/wpA.mp4", type: "video" }];
const R = (el, W, H) => { el.getBoundingClientRect = () => ({ width: W, height: H, left: 0, top: 0, right: W, bottom: H }); };
async function setup(file) {
  const env = makeEnv(ENGINE, { file: file === undefined ? null : file, head: b64({ type: "video", title: "baked" }), media: VID, lib: LIB });
  await sleep(60); const { w } = env, d = w.document, inj = env.T.inj();
  const hero = d.createElement("img"); hero.src = "https://steamloopback.host/assets/1/library_hero.jpg"; R(hero, w.innerWidth, w.innerHeight * 0.6); d.body.appendChild(hero);
  inj.candidates = () => [{ el: hero, doc: d, win: w, isImg: true, area: 1 }];
  return { env, w, d, inj, hero, focus: (id) => { inj.focusAppId = id; inj.applyForFocus(); inj.tick(); } };
}
const src = (inj) => inj.mounts[0] && inj.mounts[0].media && (inj.mounts[0].media.src || inj.mounts[0].media.getAttribute("src") || "");
(async () => {
  // default ON: unchanged behaviour
  { const { inj, focus, env } = await setup(); focus("100");
    ok(inj.mounts.length === 1, "ON (default): unpicked game shows the default wallpaper"); env.T.inj().stop(); }
  // OFF
  { const { inj, focus, env, d } = await setup(); env.T.apply({ allGames: false }); await sleep(10);
    ok(inj.defOff === true, "apply({allGames:false}) reaches the injector");
    focus("100"); ok(inj.mounts.length === 0, "OFF: unpicked game -> no wallpaper");
    ok(!d.documentElement.classList.contains("lw-kill-hero"), "OFF: unpicked game -> Steam art visible");
    focus(undefined); ok(inj.mounts.length === 0, "OFF: nothing focused -> no wallpaper");
    inj.setAssign = inj.setAssign; inj.focusAppId = "200"; inj.setAssign("wpA"); inj.tick();
    ok(inj.mounts.length === 1 && /wpA\.mp4/.test(src(inj)), "OFF: game picked from library -> its wallpaper (" + src(inj) + ")");
    ok(d.documentElement.classList.contains("lw-kill-hero"), "OFF: picked game -> hero hidden behind wallpaper");
    focus("100"); ok(inj.mounts.length === 0, "OFF: scrolling back to an unpicked game -> off again");
    inj.focusAppId = "300"; inj.setAssign("home"); inj.tick();
    ok(inj.mounts.length === 1 && /_default_x\.mp4/.test(src(inj)), "OFF: 'Main wallpaper' pick -> the baked/main wallpaper (" + src(inj) + ")");
    inj.focusAppId = "400"; inj.setAssign("off"); inj.tick(); ok(inj.mounts.length === 0, "explicit Off still off");
    inj.focusAppId = "500"; inj.setAssign("default"); inj.tick(); ok(inj.mounts.length === 0, "OFF: 'Default (game art)' -> off");
    env.T.apply({ allGames: true }); await sleep(10); inj.tick(); ok(inj.mounts.length === 1, "turning it back ON -> wallpaper returns on the focused game");
    // persisted
    await sleep(500); const saved = env.store.file ? JSON.parse(env.store.file) : {};
    ok(saved.settings && saved.settings.allGames === true && saved.pg && saved.pg["200"] === "wpA" && saved.pg["300"] === "home", "setting + picks saved to backend (" + JSON.stringify(saved.settings && saved.settings.allGames) + ")");
    inj.stop(); }
  // OFF survives a restart (hydrated from backend), and the diag box never appears while deliberately off
  { const file = JSON.stringify({ ver: 1, settings: { allGames: false }, pg: { "200": "wpA" }, def: "" });
    const { inj, focus, env, w } = await setup(file); await sleep(200);
    ok(inj.defOff === true, "OFF restored from backend after restart");
    focus("100"); ok(inj.mounts.length === 0, "restored OFF: unpicked game off"); focus("200"); ok(inj.mounts.length === 1, "restored OFF: picked game on");
    focus("100"); await sleep(10);
    const docs = [w.document]; ok(!docs.some((d) => d.getElementById("lw-bg-diag")), "no diag box while off");
    inj.stop(); }
  // global mode (Per-game wallpapers off) ignores allGames: one wallpaper everywhere
  { const { inj, focus, env } = await setup(); env.T.apply({ allGames: false, perGame: false }); await sleep(10); focus("100");
    ok(inj.mounts.length === 1, "Per-game off = one wallpaper everywhere, even with allGames off"); inj.stop(); }
  // QAM: toggle present; labels change when off
  { const { env } = await setup(); const t1 = JSON.stringify(env.T.Content());
    ok(t1.indexOf("Wallpaper on all games") > 0, "QAM has 'Wallpaper on all games' toggle");
    env.T.apply({ allGames: false }); await sleep(10);
    const walk = (n, f) => { if (Array.isArray(n)) n.forEach((x) => walk(x, f)); else if (n && typeof n === "object") { f(n); for (const k in n) walk(n[k], f); } };
    // the useState stub keeps the first settings object; render again from a fresh env with OFF stored
    const file = JSON.stringify({ ver: 1, settings: { allGames: false }, pg: {}, def: "" });
    const e2 = await setup(file); await sleep(200); env.T.inj().stop();
    const env2 = e2.env; const tree = env2.T.Content(); const labels = []; walk(tree, (n) => { if (n && n.rgOptions) n.rgOptions.forEach((o) => labels.push(o.label)); });
    ok(labels.indexOf("Main wallpaper") >= 0 && labels.indexOf("Default (game art)") >= 0, "dropdown offers Main wallpaper + Default (game art) when off (" + labels.join("|") + ")");
    e2.inj.stop(); }
  // lwCleanSettings keeps the new key, rejects junk
  { const { env } = await setup(); const c = env.T.lwCleanSettings({ allGames: false, junk: 1 }); ok(c.allGames === false && !("junk" in c), "lwCleanSettings keeps allGames"); env.T.inj().stop(); }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + ENGINE + "]"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("CRASH", e); process.exit(2); });
