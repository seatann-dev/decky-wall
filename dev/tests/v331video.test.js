// v3.3.1: a wallpaper video that fails (found on a Steam Deck, 2026-12-28: Steam kept H.264 locked, every mp4 failed and
// Home was a black box). The game art must come back at once, Steam is asked to unlock H.264, the video is tried again, and
// the wallpaper returns when it has a picture. jsdom plays nothing, so the events are fired by hand; what a real Steam does
// was checked on the Deck. Usage: node v331video.test.js ENGINE.js
const { makeEnv, sleep } = require("./harness"); const ENGINE = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64"), VID = "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default_x.mp4?v=1";
const R = (el, W, H) => { el.getBoundingClientRect = () => ({ width: W, height: H, left: 0, top: 0, right: W, bottom: H }); };
async function home(o) {
  o = o || {}; const n = { unlock: 0, load: 0, play: 0 };
  const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: VID, before(w) {
    w.DFL.Router.WindowStore = { GamepadUIMainWindowInstance: { m_history: { location: { pathname: "/library/home" } } } };
    if (!o.noSteam) w.SteamClient = { RemotePlay: { UnlockH264() { n.unlock++; if (o.throws) throw new Error("no"); } } };
    w.HTMLMediaElement.prototype.load = function () { n.load++; }; w.HTMLMediaElement.prototype.play = function () { n.play++; return Promise.resolve(); }; } });
  await sleep(60); const { w } = env, d = w.document, inj = env.T.inj(); inj.stop(); inj.running = true; inj._noCandN = 0;
  const hero = (id) => { const h = d.createElement("img"); h.src = "https://steamloopback.host/assets/" + id + "/library_hero.jpg"; R(h, w.innerWidth, Math.round(w.innerHeight * 0.6)); d.body.appendChild(h); return h; };
  const h = hero(1091500); inj.tick(); const m = inj.mounts[0]; n.unlock = n.load = n.play = 0;
  const fire = (v, t) => v.dispatchEvent(new w.Event(t));
  return { w, d, inj, h, m, n, hero, fire, kill: () => d.documentElement.classList.contains("lw-kill-hero"),
    art: (x) => !x.classList.contains("lw-hero-hide") && !d.documentElement.classList.contains("lw-kill-hero"), box: (x) => x.wrap.style.visibility !== "hidden" };
}
(async () => {
  { const e = await home(), v = e.m.media;
    ok(e.inj.mounts.length === 1 && v.tagName === "VIDEO" && !e.art(e.h) && e.box(e.m), "start: the wallpaper covers the game art");
    e.fire(v, "error");
    ok(e.art(e.h) && !e.box(e.m), "error: the game art is back and the black box is hidden, at once");
    ok(e.n.unlock === 1, "error: Steam is asked to unlock H.264 (" + e.n.unlock + ")"); ok(e.n.load === 0, "error: no retry in the same moment");
    await sleep(380); ok(e.n.load === 1 && e.n.play === 1, "0.3 s later: loaded and played again (" + e.n.load + ", " + e.n.play + ")"); ok(e.art(e.h), "still trying: the game art stays");
    e.fire(v, "loadeddata"); ok(!e.art(e.h) && e.box(e.m), "a picture: the wallpaper is back, the art hidden");
    e.fire(v, "error"); await sleep(380); ok(e.n.load === 2, "a later error starts over with the short wait"); e.inj.stop(); }
  { const e = await home(), v = e.m.media; e.fire(v, "loadeddata"); ok(!e.art(e.h) && e.box(e.m) && e.n.unlock === 0 && e.n.load === 0, "a video that plays: nothing extra is called"); e.inj.stop(); }
  { const e = await home(), v = e.m.media; let pills = 0; e.inj.showPill = () => { pills++; };
    for (let i = 0; i < 6; i++) e.fire(v, "error");
    ok(pills === 1, "the sixth error gives up, with one message on the pill (" + pills + ")"); ok(e.art(e.h) && !e.box(e.m), "given up: the game art stays, no black box");
    const h2 = e.hero(570); e.h.remove(); e.inj.tick(); const m2 = e.inj.mounts[0];
    ok(m2 && m2.el === h2, "the next game's art gets the wallpaper"); ok(m2 && (m2.media !== v ? !m2.media.__lwBad : e.art(h2) && !e.box(m2)), "a failed video moved onto it stays hidden"); e.inj.stop(); }
  { const e = await home(), v = e.m.media; e.fire(v, "error"); e.inj._swapMedia({ type: "video", video: VID + "&b" }); const nu = e.m.media;
    ok(nu !== v && e.art(e.h), "swap from a failed video: the art stays until the new one has a picture"); e.fire(nu, "loadeddata"); ok(!e.art(e.h) && e.box(e.m), "swap: the new video shows"); e.inj.stop(); }
  { const e = await home(), v = e.m.media; e.fire(v, "error"); e.inj._swapMedia({ type: "web", url: "http://localhost:1337/x.html" }); await sleep(1100);
    ok(e.m.media.tagName === "IFRAME" && e.box(e.m) && !e.art(e.h), "swap from a failed video to a web wallpaper: it shows"); e.inj.stop(); }
  for (const gone of ["retired", "emptied"]) { const e = await home(), v = e.m.media; let own = 0; v.load = () => { own++; };   // this video only: the engine may load the next one
    if (gone === "retired") v.__lwDead = true; else v.removeAttribute("src"); e.fire(v, "error"); await sleep(380);
    ok(e.n.unlock === 0 && own === 0 && e.box(e.m), "a video the engine has " + gone + ": its error is ignored"); e.inj.stop(); }
  { const e = await home(), v = e.m.media; e.inj.paused = true; e.fire(v, "error"); await sleep(380); ok(e.n.load === 1 && e.n.play === 0 && v.autoplay === false, "paused: loaded again but not played"); e.inj.stop(); }
  for (const o of [{ noSteam: true }, { throws: true }]) { const e = await home(o), v = e.m.media; e.fire(v, "error"); await sleep(380); ok(e.art(e.h) && e.n.load === 1, "without a working unlock call (" + Object.keys(o)[0] + "): art back and retried"); e.inj.stop(); }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + ENGINE + "]"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("CRASH", e); process.exit(2); });
