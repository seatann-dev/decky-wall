// v3.2.7 Wallpaper Engine folder on Linux: Chrome 158+ refuses folders under ~/.local/share in showDirectoryPicker
// ("contains system files"), and Steam keeps Workshop item folders there. On Linux the button opens the upload-folder
// picker (<input webkitdirectory>) instead; the page reads those files through a read-only stand-in folder.
// Every bake must be byte-identical to the same job done with a real folder handle. Usage: node v327wp.test.js SELECTOR.html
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
// one page per mode: "fsa" = real folder handle (today's path), "upload" = Linux upload picker
async function ready(mode, o) {
  o = o || {}; const w = await page({ platform: mode === "upload" ? "Linux x86_64" : "Win32", store: o.store });
  const wp = o.wp || workshop(); w.__p = plugin(); w.__sc = o.sc || null; w.eval("pluginHandle = window.__p; LIB = []; scenesHandle = window.__sc;");
  if (mode === "fsa") { w.__wp = wp; w.eval("wpHandle = window.__wp;"); await w.eval("scanAndRender")(); await sleep(60); }
  else { w.document.getElementById("pickwp").click(); await sleep(20); await upload(w, asUpload(wp)); }
  return w;
}
async function job(mode, fn) { const w = await ready(mode); await fn(w); await idle(w); await sleep(40); return { w, files: snap(w.__p), result: w.document.getElementById("result").textContent }; }
(async () => {
  try {
  // linux: the button opens an upload-folder picker, never showDirectoryPicker
  { const w = await page({ platform: "Linux x86_64" }); w.document.getElementById("pickwp").click(); await sleep(20);
    const inp = w.__inputs[w.__inputs.length - 1];
    ok(!!inp && inp.type === "file" && inp.hasAttribute("webkitdirectory"), "linux: an <input type=file webkitdirectory> is clicked (" + (inp ? inp.outerHTML : "none") + ")");
    ok(w.__dpCalls.length === 0, "linux: showDirectoryPicker not called for the Wallpaper Engine folder (" + JSON.stringify(w.__dpCalls) + ")");
    { const am = w.document.getElementById("apimsg").textContent; ok(/through the plugin folder/i.test(am) && /stay on this computer/i.test(am), "linux: the note says the folder comes through the plugin folder; uploads stay on this computer (" + am + ")"); }
    const sub = w.document.querySelector("p.sub").textContent; ok(/Remembers both folders\./.test(sub), "linux: the header says both folders are remembered (" + sub + ")");
    const hu = [...w.document.querySelectorAll(".hu-steps li")].map((li) => li.textContent);
    ok(hu.length === 4 && /^Plugin folder…/.test(hu[1]) && /shares the Wallpaper Engine folder/.test(hu[1]), "linux: How to use step 2 = Plugin folder…, the wallpapers come with it (" + hu[1] + ")");
    ok(/SD card/.test(hu[2]) && /older plugin/.test(hu[2]) && /Wallpaper Engine folder…/.test(hu[2]) && /upload window/.test(hu[2]), "linux: How to use step 3 = Wallpaper Engine folder… only for an SD card or an older plugin (" + hu[2] + ")"); }
  // other systems keep the folder handle (remembered between sessions)
  { const w = await page({ platform: "Win32" }); w.document.getElementById("pickwp").click(); await sleep(50);
    ok(w.__dpCalls.length === 1 && w.__dpCalls[0].id === "wp" && w.__dpCalls[0].mode === "read", "windows: showDirectoryPicker({id:'wp',mode:'read'}) as before (" + JSON.stringify(w.__dpCalls) + ")");
    ok(w.__inputs.filter((i) => i.type === "file").length === 0, "windows: no upload picker");
    ok(/Both folders are remembered between sessions/.test(w.document.getElementById("apimsg").textContent), "windows: the note is unchanged");
    ok(/Remembers both folders\./.test(w.document.querySelector("p.sub").textContent), "windows: the header is unchanged");
    const hu = [...w.document.querySelectorAll(".hu-steps li")].map((li) => li.textContent);
    ok(/^Wallpaper Engine folder… → pick the Workshop folder named 431960/.test(hu[1]) && /^Plugin folder… → pick your installed Live Wallpaper plugin folder\.$/.test(hu[2]), "windows: How to use is unchanged (" + hu[1].slice(0, 60) + " | " + hu[2] + ")"); }
  // picked: same gallery as with the real folder, name shown, not saved (an upload cannot be remembered)
  { const store = {}; const w = await page({ platform: "Linux x86_64", store }); w.document.getElementById("pickwp").click(); await sleep(20); await upload(w, asUpload(workshop()));
    const f = await ready("fsa");
    ok(w.document.getElementById("wpmsg").textContent === "431960" && /\bon\b/.test(w.document.getElementById("wpmsg").className), "picked: the pill shows 431960 (" + w.document.getElementById("wpmsg").textContent + ")");
    ok(titles(w) === titles(f) && /Neon Rain/.test(titles(w)), "picked: same tiles as a real folder (" + titles(w) + " vs " + titles(f) + ")");
    ok(!("wp" in store), "picked: nothing saved under 'wp'");
    const tw = tabBtn(w, /web/i), tf = tabBtn(f, /web/i); ok(!!tw && !!tf && tw.textContent === tf.textContent, "picked: same Web tab count (" + (tw && tw.textContent) + ")"); }
  // cancel / empty: nothing changes
  { const w = await page({ platform: "Linux x86_64" }); w.document.getElementById("pickwp").click(); await sleep(20);
    ok(w.document.getElementById("wpmsg").textContent === "not set", "cancel: still not set");
    await upload(w, []); ok(w.document.getElementById("wpmsg").textContent === "not set" && w.eval("wpHandle") === null, "empty: an empty pick leaves it not set"); }
  // bakes: every byte written to the plugin folder is the same as with a real folder handle
  for (const [name, fn] of [
    ["video Use this", async (w) => btn(w, "Neon Rain", /Use this/).click()],
    ["web Use this", async (w) => { tabBtn(w, /web/i).click(); await sleep(20); btn(w, "Orbit", /Use this/).click(); }],
    ["video + Library", async (w) => btn(w, "Koi Pond", /Library/).click()],
  ]) {
    const a = await job("fsa", fn), b = await job("upload", fn);
    const ka = Object.keys(a.files).sort(), kb = Object.keys(b.files).sort();
    ok(ka.length > 3 && JSON.stringify(ka) === JSON.stringify(kb), name + ": same files (" + ka.join(",") + " vs " + kb.join(",") + ")");
    const bad = ka.filter((k) => a.files[k] !== b.files[k]); ok(bad.length === 0, name + ": every byte identical (differs: " + bad.join(",") + ")");
    ok(/✓|Installed|Added/i.test(b.result), name + ": reports success (" + b.result.slice(0, 80) + ")");
  }
  // scene: the converted-scenes folder (real handle) still matches scenes read through the upload
  { const w = await page({ platform: "Linux x86_64" }); w.__p = plugin(); w.__sc = scenes(); w.eval("pluginHandle = window.__p; LIB = []; scenesHandle = window.__sc;");
    w.document.getElementById("pickwp").click(); await sleep(20); await upload(w, asUpload(workshop())); const t = tabBtn(w, /scene/i); if (t) { t.click(); await sleep(20); }
    const s = tile(w, "Koi Scene"); ok(!!s && /Converted ✓/.test(s.textContent), "scene: Koi Scene shows Converted ✓ (" + (s ? s.textContent.slice(0, 80) : "no tile") + ")"); }
  // repick: a second pick replaces the first
  { const w = await page({ platform: "Linux x86_64" }); w.document.getElementById("pickwp").click(); await sleep(20); await upload(w, asUpload(workshop()));
    const other = new DH("other"); other.put("900/project.json", JSON.stringify({ type: "video", file: "z.mp4", title: "Zebra" })); other.put("900/z.mp4", "Z");
    w.document.getElementById("pickwp").click(); await sleep(20); await upload(w, asUpload(other));
    ok(w.document.getElementById("wpmsg").textContent === "other" && /Zebra/.test(titles(w)) && !/Neon Rain/.test(titles(w)), "repick: shows only the new folder (" + titles(w) + ")"); }
  // reconnect (linux): a saved plugin folder brings up the Reconnect row; Reconnect asks for the plugin folder first,
  // then opens the Wallpaper Engine upload window in the same click (an upload cannot be remembered)
  const saved = (order) => { const h = plugin(); let p = "prompt"; h.queryPermission = async () => p; h.requestPermission = async () => { order.push("perm:" + h.name); return (p = "granted"); }; return h; };
  { const order = []; const w = await page({ platform: "Linux x86_64", store: { plugin: saved(order) } }); await sleep(100);
    w.HTMLInputElement.prototype.click = function () { order.push("input"); w.__inputs.push(this); };
    const row = w.document.getElementById("resumeRow");
    ok(row.style.display === "flex", "reconnect: the Reconnect row shows (" + row.style.display + ")");
    ok(/just allow access/.test(row.textContent), "reconnect: the row keeps its usual text (" + row.textContent.trim() + ")");
    w.document.getElementById("resume").click(); await sleep(100);
    ok(order.join(",") === "perm:Live Wallpaper,input", "reconnect: plugin permission first, then the upload window (" + order.join(",") + ")");
    await upload(w, asUpload(workshop()));
    ok(w.document.getElementById("wpmsg").textContent === "431960" && /Neon Rain/.test(titles(w)), "reconnect: after the pick the gallery loads (" + titles(w) + ")");
    ok(row.style.display === "none", "reconnect: the row hides once both folders are back (" + row.style.display + ")"); }
  // reconnect, slow answer: Chrome's click has expired, so no window can open; the row tells you to click the button
  { const order = []; const w = await page({ platform: "Linux x86_64", store: { plugin: saved(order) } }); await sleep(100);
    w.HTMLInputElement.prototype.click = function () { order.push("input"); w.__inputs.push(this); };
    Object.defineProperty(w.navigator, "userActivation", { value: { isActive: false }, configurable: true });
    w.document.getElementById("resume").click(); await sleep(100); const row = w.document.getElementById("resumeRow");
    ok(order.join(",") === "perm:Live Wallpaper", "expired: no upload window without a live click (" + order.join(",") + ")");
    ok(/Now click Wallpaper Engine folder/.test(row.textContent) && row.style.display === "flex", "expired: the row says to click Wallpaper Engine folder… (" + row.textContent.trim() + ")");
    ok(w.document.activeElement === w.document.getElementById("pickwp"), "expired: the Wallpaper Engine button has focus"); }
  // reconnect (windows): unchanged, no upload window
  { const order = []; const wp = workshop(); let p = "prompt"; wp.queryPermission = async () => p; wp.requestPermission = async () => (p = "granted");
    const w = await page({ platform: "Win32", store: { wp, plugin: saved(order) } }); await sleep(100);
    w.HTMLInputElement.prototype.click = function () { order.push("input"); w.__inputs.push(this); };
    ok(!/Wallpaper Engine folder/.test(w.document.getElementById("resumeRow").textContent), "windows: the row text is unchanged");
    w.document.getElementById("resume").click(); await sleep(150);
    ok(order.indexOf("input") < 0 && /Neon Rain/.test(titles(w)) && w.document.getElementById("resumeRow").style.display === "none", "windows: Reconnect restores both saved folders, no upload window (" + order.join(",") + ")"); }
  // linux, a Wallpaper Engine folder saved by an older version (before Chrome 158; Sea's Chrome has one): Chrome now
  // blocks reading it, so the page must not show it as connected or scan it; Reconnect opens the upload window instead
  { const order = []; const old = workshop(); let p = "prompt"; old.queryPermission = async () => p; old.requestPermission = async () => { order.push("perm:431960(old)"); return (p = "granted"); };
    const blocked = () => { order.push("read:old"); throw Object.assign(new Error("blocked"), { name: "NotAllowedError" }); };
    old.entries = async function* () { blocked(); }; old.values = old.entries; old.keys = old.entries; old.getDirectoryHandle = async () => blocked(); old.getFileHandle = async () => blocked();
    const w = await page({ platform: "Linux x86_64", store: { wp: old, plugin: saved(order) } }); await sleep(100);
    w.HTMLInputElement.prototype.click = function () { order.push("input"); w.__inputs.push(this); };
    ok(w.document.getElementById("wpmsg").textContent !== "431960", "old saved folder: not shown as connected on load (" + w.document.getElementById("wpmsg").textContent + ")");
    w.document.getElementById("resume").click(); await sleep(100);
    ok(order.join(",") === "perm:Live Wallpaper,input", "old saved folder: Reconnect skips it and opens the upload window (" + order.join(",") + ")");
    await upload(w, asUpload(workshop()));
    ok(/Neon Rain/.test(titles(w)) && order.indexOf("read:old") < 0, "old saved folder: the uploaded folder loads, the old one is never read (" + titles(w) + "; " + order.join(",") + ")");
    ok(w.document.getElementById("resumeRow").style.display === "none", "old saved folder: the Reconnect row hides"); }
  // linux + plugin 3.2.7: the plugin backend shares the Wallpaper Engine folder as dist/workshop/431960 (hard links), and
  // the page already remembers the plugin folder: Reconnect shows the wallpapers with no upload window (Sea: "usually
  // reconnected the asset is shown automatic not to click upload again")
  const withMirror = (p, wp) => { for (const [k, v] of Object.entries(snap(wp))) p.put("dist/workshop/431960/" + k, Buffer.from(v, "base64")); return p; };
  { const order = []; const w = await page({ platform: "Linux x86_64", store: { plugin: withMirror(saved(order), workshop()) } }); await sleep(100);
    w.HTMLInputElement.prototype.click = function () { order.push("input"); w.__inputs.push(this); };
    w.document.getElementById("resume").click(); await sleep(250);
    ok(order.join(",") === "perm:Live Wallpaper", "shared folder, Reconnect: only the plugin folder is asked, no upload window (" + order.join(",") + ")");
    ok(/Neon Rain/.test(titles(w)) && w.document.getElementById("wpmsg").textContent === "431960", "shared folder, Reconnect: the wallpapers show (" + titles(w) + ")");
    ok(w.document.getElementById("resumeRow").style.display === "none", "shared folder, Reconnect: the row hides"); }
  { const w = await page({ platform: "Linux x86_64", store: { plugin: withMirror(plugin(), workshop()) } }); await sleep(300);
    ok(/Neon Rain/.test(titles(w)) && w.__inputs.length === 0, "shared folder, already allowed: the wallpapers show on load with no clicks (" + titles(w) + ")");
    ok(w.document.getElementById("resumeRow").style.display !== "flex", "shared folder, already allowed: no Reconnect row"); }
  { const w = await page({ platform: "Linux x86_64" }); const p = withMirror(plugin(), workshop()); w.showDirectoryPicker = async () => p;
    w.document.getElementById("pickplugin").click(); await sleep(300);
    ok(/Neon Rain/.test(titles(w)) && w.__inputs.length === 0, "shared folder, Plugin folder… picked: the wallpapers show (" + titles(w) + ")"); }
  { const order = []; const p = saved(order); await (await (await p.getDirectoryHandle("dist", { create: true })).getDirectoryHandle("workshop", { create: true })).getDirectoryHandle("431960", { create: true });
    const w = await page({ platform: "Linux x86_64", store: { plugin: p } }); await sleep(100);
    w.HTMLInputElement.prototype.click = function () { order.push("input"); w.__inputs.push(this); };
    w.document.getElementById("resume").click(); await sleep(200);
    ok(order.join(",") === "perm:Live Wallpaper,input", "empty shared folder (no Workshop items): Reconnect opens the upload window (" + order.join(",") + ")"); }
  { const w = await page({ platform: "Win32", store: { plugin: withMirror(plugin(), workshop()) } }); await sleep(300);
    ok(w.document.getElementById("wpmsg").textContent === "not set", "windows: the shared folder is not used (" + w.document.getElementById("wpmsg").textContent + ")"); }
  { const norm = (s) => { const o = {}; for (const [k, v] of Object.entries(s)) { if (k.startsWith("dist/workshop/")) continue; o[k.replace(/_default_[a-z0-9]+/g, "_default_X")] = k.endsWith(".js") ? Buffer.from(Buffer.from(v, "base64").toString("utf8").replace(/_default_[a-z0-9]+/g, "_default_X")).toString("base64") : v; } return o; };
    const a = await job("fsa", async (w) => { btn(w, "Neon Rain", /Use this/).click(); });
    const p = withMirror(plugin(), workshop()); const w = await page({ platform: "Linux x86_64", store: { plugin: p } }); await sleep(300); w.eval("LIB = [];");
    const b0 = btn(w, "Neon Rain", /Use this/); if (b0) b0.click(); await idle(w); await sleep(40);
    const A = norm(a.files), B = norm(snap(p)); const diff = Object.keys({ ...A, ...B }).filter((k) => A[k] !== B[k]);
    ok(!!b0 && diff.length === 0, "shared folder: Use this writes the same plugin files as with a real Wallpaper Engine folder (" + (b0 ? diff.join(",") || "same" : "no button") + ")"); }
  // read-only stand-in: never writable, missing names are NotFoundError like a real folder
  { const w = await page({ platform: "Linux x86_64" }); w.document.getElementById("pickwp").click(); await sleep(20); await upload(w, asUpload(workshop()));
    const r = await w.eval("(async()=>{ const o={}; const d=await wpHandle.getDirectoryHandle('100'); o.file=(await (await d.getFileHandle('clip.mp4')).getFile()).size;"
      + " try{ await d.getFileHandle('nope'); o.miss='no error'; }catch(e){ o.miss=e.name; }"
      + " try{ await d.getFileHandle('new.txt',{create:true}); o.create='no error'; }catch(e){ o.create=e.name; }"
      + " try{ await wpHandle.getDirectoryHandle('100/clip.mp4'); o.slash='no error'; }catch(e){ o.slash=e.name; }"
      + " try{ await wpHandle.getFileHandle('100'); o.type='no error'; }catch(e){ o.type=e.name; }"
      + " o.perm=await wpHandle.queryPermission({mode:'read'}); return JSON.stringify(o); })()");
    const o = JSON.parse(r);
    ok(o.file === 10, "standin: reads a file (" + r + ")"); ok(o.miss === "NotFoundError", "standin: missing → NotFoundError"); ok(o.create === "NotAllowedError", "standin: create → NotAllowedError (read-only)");
    ok(o.slash === "NotFoundError" || o.slash === "TypeError", "standin: a path is not a name"); ok(o.type === "TypeMismatchError", "standin: a folder is not a file"); ok(o.perm === "granted", "standin: read permission granted"); }
  } catch (e) { fail++; console.log("  CRASH:", e && e.stack || e); }
  console.log(fail ? "FAILED " + fail + " failed, " + pass + " passed" : "ALL PASS " + pass + " passed, 0 failed", "[" + SEL + "]"); process.exit(fail ? 1 : 0);
})();
