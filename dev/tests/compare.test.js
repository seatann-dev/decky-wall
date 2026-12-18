// Usage: node compare.test.js OLD.html NEW.html — the NEW selector must bake EXACTLY like OLD (identical jobs, every byte written compared).
// (Was written for design B; DESIGN_B=1 restores those extra checks.)
// Design B must bake EXACTLY like the classic selector (same engine): run identical jobs through both
// pages' real buttons and compare every byte written to the plugin folder.
const fs = require("fs"); const { JSDOM, VirtualConsole } = require("jsdom"); const { DH } = require("./fsa"); const { File } = require("buffer");
const REF = process.argv[2], NEW = process.argv[3];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (s) => Buffer.from(s, "utf8").toString("base64");
const TPL = fs.readFileSync(process.env.ENG || __dirname + "/../src/engine.js", "utf8") /* engine the selector must carry */;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function oldBaked(lib) { return TPL.replace(/var LW_LIB_B64="[^"]*";/, 'var LW_LIB_B64="' + b64(JSON.stringify(lib)) + '";').split("__LW_HEAD__").join(b64(JSON.stringify({ type: "video", title: "old" }))).split("__LW_MEDIA__").join("http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default.mp4?v=1"); }
async function page(file) {
  const vc = new VirtualConsole(); vc.on("jsdomError", () => {});
  const dom = new JSDOM(fs.readFileSync(file, "utf8"), { runScripts: "dangerously", url: "http://localhost/", virtualConsole: vc, pretendToBeVisual: true, beforeParse(w) {
    const U = require("util"); w.TextDecoder = U.TextDecoder; w.TextEncoder = U.TextEncoder; w.showDirectoryPicker = async () => { throw new Error("no"); };
    let t = 1760000000000; w.Date.now = () => (t += 1000); let seed = 42; w.Math.random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    w.confirm = () => true; w.alert = () => {}; let n = 0; w.URL.createObjectURL = () => "blob:x" + n++; w.URL.revokeObjectURL = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null; } });
  await sleep(150); const w = dom.window; w.eval("captureVideoThumb = async function(){ return false; };"); return w;
}
function plugin() { const p = new DH("Live Wallpaper"); p.put("main.py", "x"); p.put("dist/index.js", oldBaked([{ id: "aaa", name: "A", file: "wp/aaa.mp4", type: "video" }])); p.put("dist/wp/_default.mp4", "OLDVIDEO"); p.put("dist/wp/aaa.mp4", "A"); return p; }
function workshop() {
  const wp = new DH("431960");
  wp.put("100/project.json", JSON.stringify({ type: "video", file: "clip.mp4", title: "Neon Rain", preview: "preview.jpg" })); wp.put("100/clip.mp4", "VIDEO-NEON"); wp.put("100/preview.jpg", "JPG");
  wp.put("200/project.json", JSON.stringify({ type: "web", file: "index.html", title: "Orbit", general: { properties: { speed: { type: "slider", value: 5, min: 0, max: 10, text: "Speed", order: 1 }, tint: { type: "color", value: "1 0 0", text: "Tint", order: 2 }, on: { type: "bool", value: true, text: "On", order: 3 } } } }));
  wp.put("200/index.html", "<!doctype html><html><head><title>o</title></head><body><script>window.wallpaperPropertyListener={applyUserProperties:function(){}}</script><img src='img/a.png'></body></html>"); wp.put("200/img/a.png", "PNG");
  wp.put("300/project.json", JSON.stringify({ type: "scene", title: "Puppet" }));
  wp.put("400/project.json", JSON.stringify({ type: "video", file: "k.mp4", title: "Koi Pond" })); wp.put("400/k.mp4", "VIDEO-KOI");
  return wp;
}
function snap(d, pre, out) { out = out || {}; for (const [n, h] of d.kids) { const k = (pre ? pre + "/" : "") + n; if (h.kind === "file") out[k] = h.data.toString("base64"); else snap(h, k, out); } return out; }
function diff(a, b) { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); const bad = []; for (const k of ks) if (a[k] !== b[k]) bad.push(k + (a[k] == null ? " (only in B)" : b[k] == null ? " (only in classic)" : " (bytes differ)")); return bad; }
// find the action buttons for a wallpaper title in each design
function tileOf(w, title) { return [...w.document.querySelectorAll("#gallery .tile")].find((t) => (t.textContent || "").indexOf(title) >= 0); }
function btn(w, isNew, title, kind) {
  const t = tileOf(w, title); if (!t) return null;
  if (isNew) return kind === "use" ? t.querySelector(".acts .btn.acc") : kind === "lib" ? t.querySelector('.acts .mini[title^="Add"]') : t.querySelector('.acts .mini[title^="Customize"]');
  const bs = [...t.querySelectorAll(".foot button")]; return kind === "use" ? bs.find((b) => /Use this/.test(b.textContent)) : kind === "lib" ? bs.find((b) => /Library/.test(b.textContent)) : bs.find((b) => /Customize/.test(b.textContent));
}
async function tab(w, isNew, name) {
  if (isNew) { [...w.document.querySelectorAll("#tabs button")].find((b) => b.textContent.toLowerCase().startsWith(name)).click(); }
  else { [...w.document.querySelectorAll("#gallery button")].find((b) => b.textContent.toLowerCase().indexOf(name) >= 0 && /\(\d+\)/.test(b.textContent)).click(); }
  await sleep(10);
}
async function idle(w) { for (let i = 0; i < 400; i++) { await sleep(10); if (!w.eval("LW_BUSY")) return; } }
async function run(file, isNew, job) {
  const w = await page(file); const p = plugin(); const wp = workshop(); w.__p = p; w.__wp = wp;
  w.eval("pluginHandle = window.__p; wpHandle = window.__wp; LIB = [];");
  await w.eval("scanAndRender")(); await sleep(30);
  const r = await job(w, isNew); await idle(w); await sleep(20);
  return { files: snap(p), result: w.document.getElementById("result").textContent, steps: w.document.getElementById("steps").textContent, extra: r, w };
}
const JOBS = {
  "Use this (video)": async (w, n) => { btn(w, n, "Neon Rain", "use").click(); },
  "Use this (second video)": async (w, n) => { btn(w, n, "Koi Pond", "use").click(); },
  "Use this (web, fake audio + mouse + music)": async (w, n) => { await tab(w, n, "web"); w.document.getElementById("fA").checked = true; w.document.getElementById("fM").checked = true;
    Object.defineProperty(w.document.getElementById("bgm"), "files", { value: [new w.File(["MUSIC"], "song.mp3", { type: "audio/mpeg" })] }); btn(w, n, "Orbit", "use").click(); },
  "Customize → Bake (web)": async (w, n) => { await tab(w, n, "web"); btn(w, n, "Orbit", "gear").click(); await sleep(20);
    const form = w.document.querySelector("#howto input[type=range]"); form.value = "8"; w.document.querySelector("#howto input[type=checkbox]").checked = false;
    [...w.document.querySelectorAll("#howto button")].find((b) => /Bake with these/.test(b.textContent)).click(); },
  "+ Library (video)": async (w, n) => { btn(w, n, "Koi Pond", "lib").click(); },
  "+ Library (web)": async (w, n) => { await tab(w, n, "web"); btn(w, n, "Orbit", "lib").click(); },
  "Library Remove": async (w, n) => { await w.eval("libRead")(); w.eval("renderLib()"); await sleep(10); w.document.querySelector('#libpanel button[data-rm="aaa"]').click(); },
};
(async () => {
  for (const [name, job] of Object.entries(JOBS)) {
    const a = await run(REF, false, job), b = await run(NEW, process.env.DESIGN_B === "1", job); /* both classic by default */
    const d = diff(a.files, b.files);
    ok(a.files["dist/index.js"] !== snap(plugin())["dist/index.js"], name + ": the job really changed the plugin (index.js rewritten)");
    ok(d.length === 0, name + ": plugin folder byte-identical" + (d.length ? " — " + d.slice(0, 5).join(", ") : ""));
    ok(a.result === b.result, name + ": same result message (" + b.result.slice(0, 70) + ")");
    ok(a.steps === b.steps, name + ": same next-steps text");
    const changed = Object.keys(a.files).filter((k) => a.files[k] !== snap(plugin())[k]); console.log("   ", name, "→", b.result.slice(0, 90), "| changed:", changed.join(", ").slice(0, 120));
  }
  if (process.env.DESIGN_B === "1") { // the checks below are for the retired design B page
  // gallery parity: same wallpapers, same counts, scene not bakeable
  { const a = await page(REF), b = await page(NEW); for (const w of [a, b]) { w.__wp = workshop(); w.eval("wpHandle = window.__wp;"); await w.eval("scanAndRender")(); await sleep(20); }
    const tabsB = [...b.document.querySelectorAll("#tabs button")].map((x) => x.textContent); ok(tabsB.join("|") === "Video2|Web1|Scene1", "B tabs + counts " + tabsB.join("|"));
    const titles = (w) => [...w.document.querySelectorAll("#gallery .tile")].map((t) => t.querySelector(".t,b").textContent);
    ok(titles(a).join() === titles(b).join(), "same video tiles in same order: " + titles(b).join());
    await tab(b, true, "scene"); ok(b.document.querySelectorAll("#gallery .tile.scene").length === 1 && !b.document.querySelector("#gallery .tile.scene button"), "scene tile shown, no buttons");
    ok(b.document.getElementById("webopts").hidden === true, "web options hidden on scene tab");
    await tab(b, true, "web"); ok(b.document.getElementById("webopts").hidden === false, "web options shown on web tab");
    await tab(b, true, "video"); b.document.getElementById("q").value = "koi"; b.document.getElementById("q").dispatchEvent(new b.Event("input"));
    ok(titles(b).join() === "Koi Pond", "search filters to Koi Pond (" + titles(b).join() + ")");
    b.document.getElementById("q").value = "zzz"; b.document.getElementById("q").dispatchEvent(new b.Event("input")); ok(/match/.test(b.document.getElementById("gallery").textContent), "no-match message");
    b.document.getElementById("q").value = ""; b.document.getElementById("q").dispatchEvent(new b.Event("input"));
    b.document.querySelector('#viewseg [data-v="list"]').click(); ok(b.document.querySelector("#gallery .tiles.list") && b.localStorage.getItem("decky.wall.view") === "list", "list view + remembered");
    ok(b.document.querySelectorAll("#gallery .tile").length === 2, "list view keeps tiles");
  }
  // stepper + result card
  { const b = await page(NEW); const st = () => [...b.document.querySelectorAll("#stepper .step")].map((s) => (s.classList.contains("done") ? "D" : s.classList.contains("cur") ? "C" : "-")).join("");
    ok(st() === "C--", "stepper start: step 1 current (" + st() + ")");
    b.__p = plugin(); b.__wp = workshop(); b.eval("pluginHandle = window.__p; wpHandle = window.__wp; setMsg();"); await sleep(10);
    ok(st() === "DC-", "both folders set → step 2 current (" + st() + ")");
    await b.eval("scanAndRender")(); await sleep(20); btn(b, true, "Neon Rain", "use").click(); await idle(b); await sleep(20);
    ok(st() === "DDD", "after a successful bake → all steps done (" + st() + ")");
    ok(b.document.getElementById("howto").style.display === "block", "result card visible");
    b.document.getElementById("tx").click(); ok(b.document.getElementById("howto").style.display === "none", "✕ closes the result card");
    b.document.getElementById("themeBtn").click(); ok(b.document.documentElement.getAttribute("data-theme") === "dark" && b.localStorage.getItem("decky.wall.theme") === "dark", "theme toggle → dark, remembered");
  }
  { const b = await page(NEW); b.localStorage.setItem("decky.wall.theme", "steam"); const c = await page(NEW); }
  }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("CRASH", e); process.exit(2); });
