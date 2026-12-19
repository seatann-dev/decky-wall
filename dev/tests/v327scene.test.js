// v3.2.7 Scene tab: converted scene videos bake like videos. Usage: node v327scene.test.js SELECTOR.html
const fs = require("fs"); const { JSDOM, VirtualConsole } = require("jsdom"); const { DH } = require("./fsa");
const SEL = process.argv[2]; let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Minimal IndexedDB so the page's saved-folder restore runs (store = preset handles).
function fakeIDB(store) { return { open() { const o = {}; setTimeout(() => { o.result = { createObjectStore() {}, transaction() { const tx = { objectStore() { return {
  get(k) { const r = {}; setTimeout(() => { r.result = store[k]; r.onsuccess && r.onsuccess(); }); return r; },
  put(v, k) { store[k] = v; setTimeout(() => tx.oncomplete && tx.oncomplete()); } }; } }; return tx; } }; o.onsuccess && o.onsuccess(); }); return o; } }; }
async function page(store) {
  const vc = new VirtualConsole(); vc.on("jsdomError", () => {});
  const dom = new JSDOM(fs.readFileSync(SEL, "utf8"), { runScripts: "dangerously", url: "http://localhost/", virtualConsole: vc, pretendToBeVisual: true, beforeParse(w) {
    const U = require("util"); w.TextDecoder = U.TextDecoder; w.TextEncoder = U.TextEncoder; w.showDirectoryPicker = async () => { throw new Error("no"); };
    w.indexedDB = fakeIDB(store || {}); w.Date.now = () => 1767225600000; /* fixed clock: the default video name carries Date.now() */ w.confirm = () => true; w.alert = () => {}; let n = 0;
    w.URL.createObjectURL = () => "blob:x" + n++; w.URL.revokeObjectURL = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null; } });
  await sleep(150); const w = dom.window; w.eval("captureVideoThumb = async function(){ return false; };"); return w;
}
function workshop() { const wp = new DH("431960");
  wp.put("200/project.json", JSON.stringify({ type: "scene", title: "Koi Scene", preview: "preview.jpg" })); wp.put("200/scene.pkg", "PKG"); wp.put("200/preview.jpg", "JPG-K");
  wp.put("300/project.json", JSON.stringify({ type: "scene", title: "Rain Scene", preview: "preview.jpg" })); wp.put("300/scene.pkg", "PKG"); wp.put("300/preview.jpg", "JPG-R");
  return wp; }
function scenes(big) { const s = new DH("scene-videos");
  s.put("200/project.json", JSON.stringify({ type: "video", file: "clip.mp4", title: "Koi Scene", preview: "preview.jpg" })); s.put("200/clip.mp4", big ? Buffer.alloc(61 * 1048576, 7) : "SCENE-VIDEO-KOI"); s.put("200/preview.jpg", "JPG-K");
  s.put("300/project.json", JSON.stringify({ type: "video", file: "clip.mp4", title: "Rain Scene" })); // no video file
  return s; }
function plugin() { const p = new DH("Live Wallpaper"); p.put("main.py", "x"); p.put("plugin.json", '{"name":"Live Wallpaper"}'); p.put("dist/index.js", fs.readFileSync(process.env.ENG || __dirname + "/../src/engine.js", "utf8")); return p; }
const tile = (w, t) => [...w.document.querySelectorAll("#gallery .tile")].find((x) => (x.textContent || "").indexOf(t) >= 0);
const btns = (w, t) => { const x = tile(w, t); return x ? [...x.querySelectorAll(".foot button")] : []; };
const btn = (w, t, re) => btns(w, t).find((b) => re.test(b.textContent));
const label = (w, t) => { const x = tile(w, t); const s = x && x.querySelector(".meta .s"); return s ? s.textContent : ""; };
const tab = (w, re) => [...w.document.querySelectorAll("#gallery button")].find((b) => re.test(b.textContent));
async function idle(w) { for (let i = 0; i < 400; i++) { await sleep(10); if (!w.eval("LW_BUSY")) return; } }
async function setup(o) { o = o || {}; const w = await page(o.store); w.__wp = o.wp || workshop(); w.__p = plugin(); w.__sc = o.sc === undefined ? scenes(o.big) : o.sc;
  w.eval("wpHandle = window.__wp; pluginHandle = window.__p; LIB = []; scenesHandle = window.__sc;"); await w.eval("scanAndRender")(); await sleep(40);
  const t = tab(w, /Scene/); if (t) { t.click(); await sleep(20); } return w; }
function files(d, pre, out) { out = out || {}; for (const [n, k] of d.kids) { const p = pre ? pre + "/" + n : n; if (k.kind === "file") out[p] = k.data; else files(k, p, out); } return out; }
(async () => {
  try {
  // unconverted: no scenes folder → greyed, no buttons, picker button shown
  { const w = await setup({ sc: null });
    ok(/Not converted yet/.test(label(w, "Koi Scene")) && /Not converted yet/.test(label(w, "Rain Scene")), "unconverted: both say Not converted yet (" + label(w, "Koi Scene") + ")");
    ok(btns(w, "Koi Scene").length === 0, "unconverted: no buttons on the tile");
    ok(!!tab(w, /Converted scenes folder/), "unconverted: the Scene tab has a Converted scenes folder button"); }
  // converted: Koi has a video, Rain does not (novideo)
  { const w = await setup();
    ok(/Converted ✓/.test(label(w, "Koi Scene")), "converted: Koi says Converted ✓ (" + label(w, "Koi Scene") + ")");
    ok(!!btn(w, "Koi Scene", /Use this/) && !!btn(w, "Koi Scene", /Library/), "converted: Koi has Use this and ＋ Library");
    ok(/Not converted yet/.test(label(w, "Rain Scene")) && btns(w, "Rain Scene").length === 0, "novideo: Rain (project.json but no video) stays Not converted yet"); }
  // samebytes: scene bake == the same video baked from the Video tab
  { const a = await setup(); btn(a, "Koi Scene", /Use this/).click(); await idle(a); await sleep(30);
    const wp2 = workshop(); const sv = scenes(); wp2.kids.set("200", sv.get("200"));
    const b = await setup({ wp: wp2, sc: null }); const vt = tab(b, /Video/); vt.click(); await sleep(20);
    btn(b, "Koi Scene", /Use this/).click(); await idle(b); await sleep(30);
    const fa = files(a.__p), fb = files(b.__p); const ka = Object.keys(fa).sort(), kb = Object.keys(fb).sort();
    ok(JSON.stringify(ka) === JSON.stringify(kb), "samebytes: same file list (" + ka.join(",") + " vs " + kb.join(",") + ")");
    ok(ka.every((k) => fb[k] && Buffer.compare(fa[k], fb[k]) === 0), "samebytes: every file identical");
    ok(/Installed|✓/.test(a.document.getElementById("result").textContent), "samebytes: the scene bake reports installed (" + a.document.getElementById("result").textContent.slice(0, 60) + ")"); }
  // library + libtwice
  { const w = await setup(); btn(w, "Koi Scene", /Library/).click(); await idle(w); await sleep(30);
    const lib = w.eval("JSON.stringify(LIB)"); ok(/"id":"200"/.test(lib) && /"type":"video"/.test(lib), "library: entry {id:200,type:video} (" + lib.slice(0, 120) + ")");
    const v = w.__p.get("dist/wp/200.mp4"); ok(!!v && v.data.toString() === "SCENE-VIDEO-KOI", "library: dist/wp/200.mp4 has the converted video's bytes");
    btn(w, "Koi Scene", /Library/).click(); await idle(w); await sleep(30);
    ok(JSON.parse(w.eval("JSON.stringify(LIB)")).filter((x) => x.id === "200").length === 1, "libtwice: still one entry"); }
  // wrongfolder: scenes folder = the Workshop folder → nothing converted, nothing thrown
  { const wp = workshop(); const w = await setup({ wp, sc: wp });
    ok(/Not converted yet/.test(label(w, "Koi Scene")) && /Not converted yet/.test(label(w, "Rain Scene")), "wrongfolder: nothing shows as converted"); }
  // bigvideo: >60 MB converted video asks, Cancel → Cancelled
  { const w = await setup({ big: true }); w.confirm = () => false; btn(w, "Koi Scene", /Use this/).click(); await idle(w); await sleep(30);
    ok(/^Cancelled/.test(w.document.getElementById("result").textContent.trim()), "bigvideo: cancel gives Cancelled (" + w.document.getElementById("result").textContent.slice(0, 50) + ")"); }
  // resume: saved scenes folder without permission → resume row on load; Reconnect → Converted ✓
  { const sc = scenes(); let perm = "prompt"; sc.queryPermission = async () => perm; sc.requestPermission = async () => (perm = "granted");
    const wp = workshop(); const w = await page({ wp, plugin: plugin(), scenes: sc }); await sleep(100);
    ok(w.document.getElementById("resumeRow").style.display === "flex", "resume: saved scenes folder without permission shows the Reconnect row (" + w.document.getElementById("resumeRow").style.display + ")");
    let t = tab(w, /Scene/); if (t) { t.click(); await sleep(20); }
    ok(/Not converted yet/.test(label(w, "Koi Scene")), "resume: before Reconnect, Not converted yet (" + label(w, "Koi Scene") + ")");
    w.document.getElementById("resume").click(); await sleep(150); t = tab(w, /Scene/); if (t) { t.click(); await sleep(20); }
    ok(/Converted ✓/.test(label(w, "Koi Scene")), "resume: after Reconnect, Converted ✓ (" + label(w, "Koi Scene") + ")"); }
  // pick: picking the folder stores it under 'scenes' and rescans
  { const store = {}; const wpv = workshop(); wpv.put("100/project.json", JSON.stringify({ type: "video", file: "v.mp4", title: "Neon Rain" })); wpv.put("100/v.mp4", "V"); const w = await setup({ sc: null, store, wp: wpv }); const sc = scenes(); w.showDirectoryPicker = async (o) => { w.__pickOpt = o; return sc; };
    tab(w, /Converted scenes folder/).click(); await sleep(150);
    ok(store.scenes === sc, "pick: handle saved under idb key 'scenes'");
    ok(w.__pickOpt && w.__pickOpt.mode === "read", "pick: asks read access only");
    ok(/Converted ✓/.test(label(w, "Koi Scene")), "pick: rescans and stays on the Scene tab → Converted ✓ (" + label(w, "Koi Scene") + ")"); }
  // resumeorder: Reconnect asks Workshop → plugin → scenes (plugin stays second, as in v3.2.6)
  { const order = []; const mk = (h) => { let p = "prompt"; h.queryPermission = async () => p; h.requestPermission = async () => { order.push(h.name); return (p = "granted"); }; return h; };
    const w = await page({ wp: mk(workshop()), plugin: mk(plugin()), scenes: mk(scenes()) }); await sleep(100);
    w.document.getElementById("resume").click(); await sleep(150);
    ok(order.join(",") === "431960,Live Wallpaper,scene-videos", "resumeorder: " + order.join(",")); }
  // help
  { const w = await setup(); const tx = w.document.body.textContent;
    ok(tx.indexOf("Scene wallpapers are not supported") < 0, "help: 'not supported' text is gone");
    ok(tx.indexOf("Scenes play as a looping video once converted. The converter is not public yet.") >= 0, "help: the scene note is shown"); }
  } catch (e) { fail++; console.log("  CRASH:", e && e.stack || e); }
  console.log(fail ? "FAILED " + fail + " failed, " + pass + " passed" : "ALL PASS " + pass + " passed, 0 failed", "[" + SEL + "]"); process.exit(fail ? 1 : 0);
})();
