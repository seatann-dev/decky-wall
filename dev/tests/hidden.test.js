// A mount whose target gets hidden (display:none on it or an ancestor) is dropped and the wallpaper picks again.
// Seen on the Ally 2026-12-20: Home's What's New (a Winter Sale banner) was briefly visible while the hero faded in, the
// engine mounted on the banner, then a theme hid What's New and the wallpaper stayed on it at 0x0.
const { makeEnv, sleep } = require("./harness"); const ENGINE = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
(async () => {
  const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default_x.mp4?v=1" });
  await sleep(40); const { w } = env; const d = w.document; const inj = env.T.inj(); inj.stop(); inj.running = true;
  const vw = w.innerWidth, vh = w.innerHeight;
  const R = (el, W, H, T) => { T = T || 0; el.getBoundingClientRect = () => ({ width: W, height: H, left: 0, top: T, right: W, bottom: T + H }); };
  const home = d.createElement("div"), hero = d.createElement("img"), tabs = d.createElement("div"), panel = d.createElement("div"), banner = d.createElement("img");
  hero.src = "https://steamloopback.host/customimages/2921077524_hero.png"; banner.src = "https://shared.akamai.steamstatic.com/store_item_assets/steam/clusters/seasonalsales/x/page_bg_english.webp";
  panel.appendChild(banner); tabs.appendChild(panel); home.appendChild(hero); home.appendChild(tabs); d.body.appendChild(home);
  // the race: the hero is fading in (opacity 0) while What's New is visible
  R(hero, vw, vh); hero.style.opacity = "0"; R(banner, vw, vh * 0.6, vh * 0.5);
  inj._fullAt = 0; inj.tick();
  const m0 = inj.mounts[0]; ok(m0 && m0.el === banner, "reproduces the race: mounted on the banner (" + (m0 && m0.el === hero ? "hero" : m0 ? "?" : "none") + ")");
  const V = m0 && m0.media;
  // the theme hides What's New; the hero is shown
  R(banner, 0, 0, 0); hero.style.opacity = "1";
  inj._fullAt = 0; inj.tick();
  ok(inj.mounts.length === 1 && inj.mounts[0].el === banner, "one hidden tick is not enough (a re-render can blink)");
  inj._fullAt = 0; inj.tick();
  const m1 = inj.mounts[0];
  ok(inj.mounts.length === 1 && m1.el === hero, "hidden on two ticks -> picked again: now on the hero (" + (m1 && m1.el === banner ? "banner" : m1 ? "?" : "none") + ")");
  ok(m1 && m1.media === V, "same video element (no reload)");
  ok(!banner.classList.contains("lw-hero-hide") && !(m0.wrap.isConnected), "old mount cleaned up");
  // a hidden Steam window (desktop mode, game running) is not a hidden target
  R(hero, 0, 0); Object.defineProperty(d, "visibilityState", { configurable: true, get: () => "hidden" });
  inj._fullAt = 0; inj.tick(); inj._fullAt = 0; inj.tick(); inj._fullAt = 0; inj.tick();
  ok(inj.mounts.length === 1 && inj.mounts[0].el === hero, "window hidden: the mount stays");
  inj.stop();
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + ENGINE + "]"); process.exit(fail ? 1 : 0);
})();
