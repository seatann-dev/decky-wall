const { makeEnv, sleep } = require("./harness"); const ENGINE = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
(async () => {
  const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default_x.mp4?v=1" });
  await sleep(40); const { w } = env; const d = w.document; const inj = env.T.inj(); inj.stop(); inj.running = true; inj._noCandN = 0;
  const vw = w.innerWidth, vh = w.innerHeight; const R = (el, W, H, T) => { T = T || 0; el.getBoundingClientRect = () => ({ width: W, height: H, left: 0, top: T, right: W, bottom: T + H }); };
  const app = d.createElement("div"), page = d.createElement("div"), row = d.createElement("div"), cap = d.createElement("div"), other = d.createElement("div");
  R(app, vw, vh); R(page, vw, vh); R(row, vw, vh * 0.3); R(cap, 200, 120); cap.tabIndex = 0; cap["__reactProps$t"] = { appid: 3563938354 };
  const sect = d.createElement("div"); R(sect, vw, vh * 2, vh * 0.38); page.appendChild(other); page.appendChild(sect); sect.appendChild(row); row.appendChild(cap); app.appendChild(page); d.body.appendChild(app); cap.focus();
  ok(d.activeElement === cap, "capsule focused");
  let cands = []; inj.candidates = () => cands;
  inj.tick(); inj.tick(); ok(inj.mounts.length === 0, "no fallback before 3 empty ticks");
  inj.tick(); const m = inj.mounts[0];
  ok(m && m.fallback === true, "fallback mounted when Home has no hero art (shortcut focused)");
  ok(m && m.el === page, "fallback container = lowest ancestor that covers the screen FROM THE TOP (skips the section starting at 38%) got " + (m && m.el === sect ? "sect" : "?"));
  ok(m && m.wrap.style.height === vh + "px", "wrap is one screen tall (" + (m && m.wrap.style.height) + ")");
  ok(m && page.firstChild === m.wrap, "wrap inserted as FIRST child (behind content)");
  ok(m && m.wrap.style.getPropertyValue("z-index") === "-1" && m.wrap.style.getPropertyPriority("z-index") === "important", "wrap z-index -1 !important");
  ok(page.classList.contains("lw-bg-iso"), "container isolated (own stacking context)");
  const M = m && m.media;
  // a real game gets focus -> hero art appears -> promote to the proven hero path, same video element
  const hero = d.createElement("img"); hero.src = "https://steamloopback.host/assets/1091500/library_hero.jpg"; page.insertBefore(hero, sect); R(hero, vw, vh * 0.6);
  cands = [{ el: hero, doc: d, win: w, isImg: true, area: vw * vh * 0.6 }]; inj.tick();
  ok(inj.mounts.length === 1 && inj.mounts[0].fallback === false && inj.mounts[0].el === hero, "promoted to hero mount when hero appears");
  ok(inj.mounts[0].media === M, "same video element reused across promotion (no reload)");
  ok(!page.classList.contains("lw-bg-iso") && !(m.wrap.isConnected), "fallback cleaned up (class + wrap removed)");
  ok(inj._everHero === true, "everHero set");
  // once a hero has been seen, no fallback again (scope stays narrow)
  hero.remove(); inj.mounts[0].wrap.remove(); cands = []; inj.tick(); inj.tick(); inj.tick(); inj.tick();
  ok(inj.mounts.length === 0, "no fallback after a hero was seen this session");
  // focused element that is NOT a game capsule -> no fallback
  { const env2 = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: "http://x/v.mp4" }); await sleep(30);
    const w2 = env2.w, d2 = w2.document, i2 = env2.T.inj(); i2.stop(); i2.running = true; i2.candidates = () => [];
    const p2 = d2.createElement("div"), b2 = d2.createElement("button"); R(p2, w2.innerWidth, w2.innerHeight); p2.appendChild(b2); d2.body.appendChild(p2); b2.focus();
    i2.tick(); i2.tick(); i2.tick(); i2.tick(); ok(i2.mounts.length === 0, "no fallback when focus is not a game capsule (e.g. settings button)"); i2.stop(); }
  inj.stop();
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + ENGINE + "]"); process.exit(fail ? 1 : 0);
})();
