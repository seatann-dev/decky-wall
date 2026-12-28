// v3.3.1 selector: on Linux the wallpapers come from the plugin folder. When none show up the page must say why (older plugin,
// or nothing shared yet), and when Chrome refuses the plugin folder it must say how to allow it. Found on a Steam Deck,
// 2026-12-28 (selector 3.3.0 on plugin 3.2.6). Usage: node v331selector.test.js SELECTOR.html
const fs = require("fs"); const { JSDOM, VirtualConsole } = require("jsdom"); const { DH } = require("./fsa"); const { File } = require("buffer");
const SEL = process.argv[2]; let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function fakeIDB(store) { return { open() { const o = {}; setTimeout(() => { o.result = { createObjectStore() {}, transaction() { const tx = { objectStore() { return {
  get(k) { const r = {}; setTimeout(() => { r.result = store[k]; r.onsuccess && r.onsuccess(); }); return r; },
  put(v, k) { store[k] = v; setTimeout(() => tx.oncomplete && tx.oncomplete()); } }; } }; return tx; } }; o.onsuccess && o.onsuccess(); }); return o; } }; }
async function page(o) {
  o = o || {}; const vc = new VirtualConsole(); vc.on("jsdomError", (e) => { if (process.env.DEBUG) console.log("jsdomError", e.message); });
  const dom = new JSDOM(fs.readFileSync(SEL, "utf8"), { runScripts: "dangerously", url: "http://localhost/", virtualConsole: vc, pretendToBeVisual: true, beforeParse(w) {
    const U = require("util"); w.TextDecoder = U.TextDecoder; w.TextEncoder = U.TextEncoder;
    w.__dpCalls = []; w.showDirectoryPicker = async (opt) => { w.__dpCalls.push(opt); throw Object.assign(new Error("cancel"), { name: "AbortError" }); };
    if (o.platform !== undefined) Object.defineProperty(w.navigator, "platform", { get: () => o.platform, configurable: true });
    w.indexedDB = fakeIDB(o.store || {}); let t = 1760000000000; w.Date.now = () => (t += 1000); let seed = 42; w.Math.random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    w.confirm = () => true; w.alert = () => {}; let n = 0; w.URL.createObjectURL = () => "blob:x" + n++; w.URL.revokeObjectURL = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null;
    w.__inputs = []; w.HTMLInputElement.prototype.click = function () { w.__inputs.push(this); }; } });
  await sleep(150); const w = dom.window; w.eval("captureVideoThumb = async function(){ return false; };"); return w;
}
function workshop() {
  const wp = new DH("431960");
  wp.put("100/project.json", JSON.stringify({ type: "video", file: "clip.mp4", title: "Neon Rain", preview: "preview.jpg" })); wp.put("100/clip.mp4", "VIDEO-NEON"); wp.put("100/preview.jpg", "JPG");
  wp.put("200/project.json", JSON.stringify({ type: "web", file: "index.html", title: "Orbit", general: { properties: { speed: { type: "slider", value: 5, min: 0, max: 10, text: "Speed", order: 1 } } } }));
  wp.put("200/index.html", "<!doctype html><html><head><title>o</title></head><body><script>window.wallpaperPropertyListener={applyUserProperties:function(){}}</script><img src='img/a.png'></body></html>"); wp.put("200/img/a.png", "PNG"); wp.put("200/img/deep/b.png", "PNG2");
  wp.put("300/project.json", JSON.stringify({ type: "scene", title: "Koi Scene", preview: "preview.jpg" })); wp.put("300/scene.pkg", "PKG"); wp.put("300/preview.jpg", "JPG-K");
  wp.put("400/project.json", JSON.stringify({ type: "video", file: "k.mp4", title: "Koi Pond" })); wp.put("400/k.mp4", "VIDEO-KOI");
  return wp;
}
function scenes() { const s = new DH("scene-videos"); s.put("300/project.json", JSON.stringify({ type: "video", file: "clip.mp4", title: "Koi Scene" })); s.put("300/clip.mp4", "SCENE-VIDEO-KOI"); return s; }
function plugin() { const p = new DH("Live Wallpaper"); p.put("main.py", "x"); p.put("plugin.json", '{"name":"Live Wallpaper"}'); p.put("dist/index.js", fs.readFileSync(process.env.ENG || __dirname + "/../src/engine.js", "utf8")); return p; }
// what <input webkitdirectory> hands the page: one File per file, webkitRelativePath = "<picked folder>/<path inside>"
function asUpload(d, pre, out) { out = out || []; pre = pre || d.name; for (const [n, k] of d.kids) { const p = pre + "/" + n; if (k.kind === "file") { const f = new File([k.data], n); Object.defineProperty(f, "webkitRelativePath", { value: p }); out.push(f); } else asUpload(k, p, out); } return out; }
function snap(d, pre, out) { out = out || {}; for (const [n, h] of d.kids) { const k = (pre ? pre + "/" : "") + n; if (h.kind === "file") out[k] = h.data.toString("base64"); else snap(h, k, out); } return out; }
const tile = (w, t) => [...w.document.querySelectorAll("#gallery .tile")].find((x) => (x.textContent || "").indexOf(t) >= 0);
const btn = (w, t, re) => { const x = tile(w, t); return x ? [...x.querySelectorAll(".foot button")].find((b) => re.test(b.textContent)) : null; };
const titles = (w) => [...w.document.querySelectorAll("#gallery .tile .meta .t")].map((x) => x.textContent).sort().join("|") || [...w.document.querySelectorAll("#gallery .tile")].length + " tiles";
const tabBtn = (w, re) => [...w.document.querySelectorAll("#gallery button")].find((b) => re.test(b.textContent) && /\(\d+\)/.test(b.textContent));
async function idle(w) { for (let i = 0; i < 400; i++) { await sleep(10); if (!w.eval("LW_BUSY")) return; } }
async function upload(w, files) { const inp = w.__inputs[w.__inputs.length - 1]; Object.defineProperty(inp, "files", { value: files, configurable: true }); inp.dispatchEvent(new w.Event("change")); await sleep(150); }
const said = (w) => w.document.getElementById("howto").style.display === "block" ? w.document.getElementById("result").textContent : "";
const shown = (w) => w.document.querySelectorAll("#gallery .tile").length;
function share(p) { const m = workshop(); for (const [k, v] of Object.entries(snap(m))) p.put("dist/workshop/431960/" + k, Buffer.from(v, "base64")); return p; }
async function connect(p, platform) { const w = await page({ platform: platform || "Linux x86_64" }); w.showDirectoryPicker = async () => p; w.document.getElementById("pickplugin").click(); await sleep(300); return w; }
(async () => {
  try {
    { const w = await connect(plugin()); ok(/older than this selector/.test(said(w)), "plugin without v3.3.0's files: says it is older (" + said(w).slice(0, 60) + ")");
      ok(!!w.document.querySelector('#result a[href*="releases/latest"]'), "and links the latest zip"); ok(w.document.getElementById("plugmsg").textContent === "Live Wallpaper", "the plugin folder still counts as connected"); }
    { const p = plugin(); p.put("web-shim.js", "x"); const w = await connect(p); ok(/hasn.t shared any wallpapers yet/.test(said(w)), "current plugin, nothing shared yet: says so (" + said(w).slice(0, 60) + ")"); }
    { const p = share(plugin()); p.put("web-shim.js", "x"); const w = await connect(p); ok(shown(w) >= 2, "current plugin with shared wallpapers: they show (" + shown(w) + ")"); ok(said(w) === "", "and nothing is said"); }
    { const w = await connect(share(plugin())); ok(shown(w) >= 2 && said(w) === "", "plugin 3.2.7 (shares, no v3.3.0 files): wallpapers show, nothing is said"); }
    { const w = await connect(plugin(), "Win32"); ok(said(w) === "", "Windows: the Wallpaper Engine folder is its own button, nothing is said"); }
    { const w = await page({ platform: "Linux x86_64" }); w.document.getElementById("pickplugin").click(); await sleep(150);
      ok(/flatpak override --user --filesystem=~\/homebrew\/plugins com\.google\.Chrome/.test(said(w)), "Linux, no folder came back: shows the one-time permission"); }
    { const w = await page({ platform: "Win32" }); w.document.getElementById("pickplugin").click(); await sleep(150); ok(said(w) === "", "Windows, cancelled: stays quiet"); }
  } catch (e) { fail++; console.log("  CRASH:", e && e.stack || e); }
  console.log(fail ? "FAILED " + fail + " failed, " + pass + " passed" : "ALL PASS " + pass + " passed, 0 failed", "[" + SEL + "]"); process.exit(fail ? 1 : 0);
})();
