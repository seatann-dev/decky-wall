// v3.2.2 review fixes in the engine.
const { makeEnv, sleep } = require("./harness"); const ENGINE = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64");
(async () => {
  // B1: a data-URI video removed before its fetch finishes must not get a blob URL
  { let made = 0; const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: "data:video/mp4;base64,AAAA",
      before(w) { let res; w.fetch = () => new Promise((r) => { res = r; w.__res = () => r({ blob: () => Promise.resolve(new w.Blob(["x"])) }); }); w.URL.createObjectURL = () => { made++; return "blob:x" + made; }; w.URL.revokeObjectURL = () => {}; } });
    await sleep(40); const { w } = env; const inj = env.T.inj(); inj._warmBlobObj = null;
    const v = inj._makeMedia(w.document, w); inj.mounts = [{ kind: "video", media: v, wrap: w.document.createElement("div"), el: w.document.createElement("div"), doc: w.document, win: w }];
    inj.removeMount(inj.mounts[0]); w.__res(); await sleep(20);
    ok(made === 0 && !v.__lwBlob, "removed video gets no blob URL after a late fetch (made=" + made + ")"); inj.stop(); }
  // B2: same-key branch keeps p in step
  { const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: "http://x/v.mp4" }); await sleep(40); const inj = env.T.inj();
    const want = inj.libPayload(undefined); inj._curKey = env.T.lwKeyOf(want); inj.p = { type: "web", url: "http://other" }; inj.applyForFocus();
    ok(inj.p && inj.p.type === "video", "applyForFocus same key resets p to what is wanted (" + (inj.p && inj.p.type) + ")"); inj.stop(); }
  // B3: stop() clears the diag box
  { const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: "http://x/v.mp4" }); await sleep(40); const inj = env.T.inj();
    inj.showDiag(); ok(!!env.w.document.getElementById("lw-bg-diag"), "diag shown"); inj.stop(); ok(!env.w.document.getElementById("lw-bg-diag"), "stop() removes the diag box"); }
  // B4: DOM changes with nothing mounted -> no rescan within 100 ms; mounted+broken -> fast
  { const env = makeEnv(ENGINE, { file: null, head: b64({ type: "video", title: "t" }), media: "http://x/v.mp4" }); await sleep(40); const inj = env.T.inj();
    let n = 0; const real = inj.tick.bind(inj); inj.tick = () => { n++; }; inj.mounts = []; inj.scheduleRemount(); await sleep(100); const early = n; await sleep(250);
    ok(early === 0 && n === 1, "unmounted: one rescan after ~250 ms, not 24 ms (early=" + early + ", total=" + n + ")"); inj.tick = real; inj.stop(); }
  // B5: unreadable settings.json is never overwritten; backend keeps being retried
  { const env = makeEnv(ENGINE, { file: "{not json" }); await sleep(300);
    ok(env.T.hyd() === false, "corrupt settings.json -> not hydrated"); env.T.apply({ dim: 30 }); await sleep(450);
    ok(env.store.file === "{not json", "corrupt settings.json left untouched (" + env.store.file + ")"); env.T.inj().stop(); }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + ENGINE + "]"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("CRASH", e); process.exit(2); });
