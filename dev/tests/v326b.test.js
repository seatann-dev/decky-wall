// v3.2.6-test3 fixes (found on the Ally, 2026-12-18):
//  1) Steam now serves hero art from /clientassets/libraryhero/<id>/ and /libraryheroblur/<id>/ — short appids must parse.
//  2) Steam can keep a quit game in its running list; if Steam's own status says "ready to launch" (11), don't stay paused.
const { makeEnv, sleep } = require("./harness"); const ENGINE = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
const VID = "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default_x.mp4?v=1";
const R = (el, W, H) => { el.getBoundingClientRect = () => ({ width: W, height: H, left: 0, top: 0, right: W, bottom: H }); };
(async () => {
  { const { T } = makeEnv(ENGINE, { file: null }); const P = T.parseAppId;
    ok(P("https://steamloopback.host/clientassets/libraryhero/570/library_hero.jpg") === "570", "libraryhero/570 → 570 (" + P("https://steamloopback.host/clientassets/libraryhero/570/library_hero.jpg") + ")");
    ok(P("https://steamloopback.host/clientassets/libraryhero/440/64c87dbd90ae6095132729779f.jpg") === "440", "libraryhero with hash file name → 440");
    ok(P("https://steamloopback.host/clientassets/libraryheroblur/570/64c87dbd90ae6095132729779f.jpg") === "570", "libraryheroblur/570 → 570 (" + P("https://steamloopback.host/clientassets/libraryheroblur/570/64c87dbd90ae6095132729779f.jpg") + ")");
    ok(P("https://steamloopback.host/assets/730/library_600x900.jpg?c=1") === "730", "assets/730 still → 730");
    ok(P("https://steamloopback.host/customimages/3563938354_hero.png?v=1787589913") === "3563938354", "custom shortcut hero still parses");
    ok(P("http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/570.mp4") === null, "our own plugin files are still ignored"); }
  { const route = { p: "/library/home" }; let status = 4;
    const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: VID,
      before(w) { w.DFL.Router.WindowStore = { GamepadUIMainWindowInstance: { m_history: { location: { get pathname() { return route.p; } } } } };
        w.appStore = { GetAppOverviewByAppID: (id) => (id === 4093972128 ? { display_status: status } : null) }; } });
    await sleep(60); const { w } = env; const d = w.document; const inj = env.T.inj(); inj.stop(); inj.running = true; inj._noCandN = 0;
    const h = d.createElement("img"); h.src = "https://steamloopback.host/assets/1091500/library_hero.jpg"; R(h, w.innerWidth, Math.round(w.innerHeight * 0.6)); d.body.appendChild(h);
    inj.tick(); ok(inj.mounts.length === 1 && inj.paused === false, "Home: wallpaper mounted, not paused");
    w.DFL.Router.MainRunningApp = { appid: 4093972128, display_name: "Endfield" }; status = 4; inj.tick();
    ok(inj.paused === true, "game really running (status 4) → paused");
    status = 11; inj.tick(); ok(inj.paused === false, "Steam still lists the game but its status is 11 (ready to launch) → not paused");
    status = 4; inj.tick(); ok(inj.paused === true, "running again → paused again");
    w.DFL.Router.MainRunningApp = { appid: 1 }; inj.tick(); ok(inj.paused === true, "running app with no overview → still treated as running (safe default)");
    delete w.appStore; w.DFL.Router.MainRunningApp = { appid: 4093972128 }; inj.tick(); ok(inj.paused === true, "no appStore at all → still treated as running");
    w.DFL.Router.MainRunningApp = null; inj.tick(); ok(inj.paused === false, "nothing running → not paused");
    inj.stop(); }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + ENGINE + "]"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("CRASH", e); process.exit(2); });
