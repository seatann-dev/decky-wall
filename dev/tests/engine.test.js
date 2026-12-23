const { makeEnv, sleep } = require("./harness");
const ENGINE = process.argv[2]; let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) { pass++; } else { fail++; console.log("  FAIL:", msg); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
const VID = "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default.mp4?v=1";
const fast = (w) => { const st = w.setTimeout.bind(w); w.setTimeout = (f, ms, ...a) => st(f, Math.min(ms || 0, 30), ...a); };
(async () => {
  // --- pure helpers
  { const { T } = makeEnv(ENGINE);
    ok(T.parseAppId("http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/x.jpg") === null, "plugin thumb URL must not parse as appID (was 1337)");
    ok(T.parseAppId("data:image/svg+xml,%3Csvg width=%222000%22") === null, "data: URI must not parse");
    ok(T.parseAppId("https://steamloopback.host/assets/1091500/library_hero.jpg") === "1091500", "steam hero still parses");
    ok(T.parseAppId("https://x/customimages/123456_hero.png") === "123456", "custom hero still parses");
    ok(T.lwKeyOf({ type: "video", video: "a" }) === T.lwKeyOf({ type: "video", video: "a", title: "x" }), "same media -> same key");
    ok(T.lwKeyOf({ type: "video", video: "a" }) !== T.lwKeyOf({ type: "video", video: "b" }), "different media -> different key");
    const c = T.lwCleanSettings({ enabled: "false", dim: "abc", zoom: "150", fit: "weird", showPill: false, offx: null });
    ok(!("enabled" in c) && !("dim" in c) && c.zoom === 150 && !("fit" in c) && c.showPill === false && !("offx" in c), "settings sanitised: " + JSON.stringify(c));
    const g = T.lwCleanPg({ a: "x", b: 0, c: null, d: 5, e: "" });
    ok(JSON.stringify(g) === '{"a":"x","b":0}', "pg sanitised " + JSON.stringify(g));
  }
  // --- H3: backend that FAILS must never unlock saving
  { const env = makeEnv(ENGINE, { backend: { settings_load: () => Promise.reject("boom"), settings_save: () => Promise.resolve(true) }, before: fast });
    await sleep(600);
    env.T.apply({ dim: 30 }); env.T.lwBEPersistNow(); await sleep(450);
    ok(!env.calls.some((c) => c[0] === "settings_save"), "failed load: NO settings_save may be sent (H3)");
    ok(env.T.tries() >= 6, "load was retried (tries=" + env.T.tries() + ")");
    ok(env.calls.filter((c) => c[0] === "settings_load").every((c) => c[1] === 0), "settings_load always called with NO 2nd arg");
  }
  // --- hanging backend: timeout path also stays blocked
  { const env = makeEnv(ENGINE, { backend: { settings_load: () => new Promise(() => {}), settings_save: () => Promise.resolve(true) }, before: fast });
    await sleep(600); env.T.lwBEPersistNow(); await sleep(50);
    ok(!env.calls.some((c) => c[0] === "settings_save"), "hanging load: no save");
    ok(env.T.tries() >= 2, "hanging load retried via timeout (tries=" + env.T.tries() + ")");
  }
  // --- first run ("{}") unlocks saving; real file is applied; reset persists; flush on dismount
  { const env = makeEnv(ENGINE, { file: null }); await sleep(80);
    ok(env.T.hyd() === true, "first run {} -> hydrated");
    env.T.apply({ dim: 10 }); await sleep(400);
    ok(env.calls.some((c) => c[0] === "settings_save"), "first run: saves flow");
  }
  { const bk = ((k) => { let h = 5381; for (const c of k) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return "b" + h.toString(36); })("v:" + VID); // v3.3.0: a default counts for the bake it was chosen on (v330 R7: a newer "Use this" wins)
    const file = JSON.stringify({ ver: 1, settings: { dim: 40, zoom: 130, perGame: false }, pg: { "111": "wpA", "222": 0 }, def: "wpA", bk });
    const env = makeEnv(ENGINE, { file, head: b64({ type: "video", title: "t" }), media: VID, lib: [{ id: "wpA", name: "A", file: "wp/wpA.mp4", type: "video" }] });
    await sleep(80);
    ok(env.T.settings().dim === 40 && env.T.settings().zoom === 130, "file settings applied");
    ok(env.T.inj().pg["111"] === "wpA" && env.T.inj().pg["222"] === 0, "file pg applied");
    ok(env.T.inj()._homeDefId === "wpA", "home default applied");
    ok(env.T.inj().perGameOff === true, "global mode (perGame:false) applied from file");
    env.calls.length = 0; env.T.inj().resetAssign(); await sleep(30);
    const sv = env.calls.filter((c) => c[0] === "settings_save");
    ok(sv.length >= 1 && JSON.parse(sv[sv.length - 1][2]).pg && Object.keys(JSON.parse(sv[sv.length - 1][2]).pg).length === 0, "M7: resetAssign persisted pg:{}");
    env.calls.length = 0; env.T.apply({ dim: 15 }); env.T.index().onDismount(); await sleep(20);
    ok(env.calls.some((c) => c[0] === "settings_save" && JSON.parse(c[2]).settings.dim === 15), "L15: pending save flushed on dismount");
  }
  // --- swap / spare / pause / sandbox on a fake hero
  { const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: VID,
      lib: [{ id: "wpB", name: "B", file: "wp/wpB.mp4", type: "video" }, { id: "wpW", name: "W", file: "wp/wpW/index.html", type: "web" }] });
    await sleep(60);
    const { w } = env; const inj = env.T.inj(); inj.stop(); inj.running = true;
    const mk = () => { const p = w.document.createElement("div"); const im = w.document.createElement("img"); p.appendChild(im); w.document.body.appendChild(p); return { el: im, doc: w.document, win: w, isImg: true, area: 1 }; };
    let cands = [mk()]; inj.candidates = () => cands;
    inj.tick(); const m1 = inj.mounts[0]; ok(!!m1 && m1.media && m1.media.tagName === "VIDEO", "mounted video");
    const M1 = m1.media;
    // Steam replaces the hero element: old el+wrap vanish, a new hero appears
    m1.el.parentElement.remove(); cands = [mk()]; inj.tick();
    ok(inj.mounts.length === 1 && inj.mounts[0].media === M1, "issue#1: same video element reused across a hero remount (no reload)");
    // stale children are retired on swap (M11)
    const m = inj.mounts[0]; const junk1 = w.document.createElement("video"), junk2 = w.document.createElement("iframe");
    m.wrap.insertBefore(junk1, m.dim); m.wrap.insertBefore(junk2, m.dim);
    inj._swapMedia({ type: "video", video: "http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/wpB.mp4", title: "B" });
    ok(!junk1.isConnected && !junk2.isConnected, "M11: orphaned media removed on swap");
    const vids = m.wrap.querySelectorAll("video,iframe").length; ok(vids <= 2, "wrap holds at most new+fading media (" + vids + ")");
    // M8: swap while paused must not play / load
    inj.paused = true; inj._swapMedia({ type: "web", url: "http://localhost:1337/x/index.html", title: "W" });
    ok(m.media.tagName === "IFRAME" && m.media.src === "about:blank", "M8: web swap while paused stays blank");
    inj._swapMedia({ type: "video", video: "http://h/v.mp4", title: "V" });
    ok(m.media.autoplay === false, "M8: video swap while paused does not autoplay");
    inj.paused = false;
    // H4: inline web gets sandbox, served web does not
    inj.p = { type: "web", html: "<p>x</p>", title: "i" }; const fi = inj._makeMedia(w.document, w);
    ok(fi.getAttribute("sandbox") === "allow-scripts", "H4: srcdoc iframe sandboxed");
    inj.p = { type: "web", url: "http://localhost:1337/a", title: "s" }; const fs2 = inj._makeMedia(w.document, w);
    ok(fs2.getAttribute("sandbox") === "allow-scripts", "v3.3.0: a page on Decky's own address is fenced off");
    // global mode
    inj.pg = { "555": "wpB" }; inj.setPerGame(false);
    ok(inj.libPayload("555") === inj.baseP, "global mode: per-game ignored");
    inj.setPerGame(true); ok(inj.libPayload("555") !== inj.baseP, "per-game back on");
    // focus scan gate
    inj.paused = true; let scanned = false; const cd = w.__T; inj._ffid = () => { scanned = true; return null; }; inj.focusScan();
    ok(!scanned, "M10: focusScan exits early while paused"); inj.paused = false;
    // diag newline
    inj.showDiag(); const dg = w.document.getElementById("lw-bg-diag");
    ok(dg && dg.textContent.indexOf("\\n") < 0 && dg.textContent.indexOf("\n") > 0, "L18: diag has a real newline");
    inj.stop(); ok(!inj._spare, "stop drops spare");
  }
  // --- localStorage throwing (opaque origin) must not block backend saves
  { const env = makeEnv(ENGINE, { file: null, noLS: true }); await sleep(80);
    env.T.apply({ dim: 25 }); await sleep(400);
    ok(env.calls.some((c) => c[0] === "settings_save"), "saves reach backend even when localStorage throws"); }
  // --- global mode: tapping a picker tile sets the one wallpaper (setDefault), per-game controls hidden
  { const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: VID, lib: [{ id: "wpB", name: "B", file: "wp/wpB.mp4", type: "video" }] });
    await sleep(40); env.T.apply({ perGame: false }); const inj = env.T.inj(); let called = null;
    inj.setDefault = (id) => { called = "def:" + id; }; inj.setAssign = (id) => { called = "asg:" + id; };
    const walk = (n, f) => { if (Array.isArray(n)) n.forEach((x) => walk(x, f)); else if (n && typeof n === "object") { f(n); for (const k in n) walk(n[k], f); } };
    const env2tree = env.T.Content(); let clicks = []; let labels = [];
    walk(env2tree, (n) => { if (typeof n.onClick === "function") clicks.push(n.onClick); if (typeof n.label === "string") labels.push(n.label); });
    // the useState stub returns initial settings captured before apply -> rebuild with s.perGame false by re-rendering
    clicks.forEach((c) => { try { c(); } catch (e) {} });
    ok(called && called.indexOf("def:") === 0, "global mode: tile tap -> setDefault (" + called + ")");
    ok(labels.indexOf("Wallpaper for this game") < 0 && labels.indexOf("Set as Home default") < 0, "global mode hides per-game dropdown + toggle (" + labels.join("|") + ")");
    inj.stop(); }
  // --- QAM renders and has the new toggle
  { const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: VID }); await sleep(30);
    const tree = JSON.stringify(env.T.Content());
    ok(tree.indexOf("Per-game wallpapers") > 0, "QAM has Per-game wallpapers toggle");
    ok(tree.indexOf("Zoom") > 0, "video sliders present");
  }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed  [" + ENGINE + "]");
  process.exit(fail ? 1 : 0);
})();
