// v3.2.6 selector fixes (AUDIT-v3.2.5.md S1, S2, S13). Usage: node v326selector.test.js SELECTOR.html
// (S7 streamed backup + S14 honest ".bak" message are covered by compare.test.js: same bytes, same text.)
const fs = require("fs"); const { JSDOM, VirtualConsole } = require("jsdom"); const { DH } = require("./fsa");
const SEL = process.argv[2]; let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function page() {
  const vc = new VirtualConsole(); vc.on("jsdomError", () => {});
  const dom = new JSDOM(fs.readFileSync(SEL, "utf8"), { runScripts: "dangerously", url: "http://localhost/", virtualConsole: vc, pretendToBeVisual: true, beforeParse(w) {
    const U = require("util"); w.TextDecoder = U.TextDecoder; w.TextEncoder = U.TextEncoder; w.showDirectoryPicker = async () => { throw new Error("no"); };
    w.confirm = () => true; w.alert = (m) => { w.__alerts = (w.__alerts || 0) + 1; }; let n = 0; w.__revoked = new Set();
    w.URL.createObjectURL = () => "blob:x" + n++; w.URL.revokeObjectURL = (u) => w.__revoked.add(u); w.HTMLCanvasElement.prototype.getContext = () => null; } });
  await sleep(150); const w = dom.window; w.eval("captureVideoThumb = async function(){ return false; };"); return w;
}
function workshop() { const wp = new DH("431960");
  wp.put("100/project.json", JSON.stringify({ type: "video", file: "clip.mp4", title: "Neon Rain", preview: "preview.jpg" })); wp.put("100/clip.mp4", "VIDEO-NEON"); wp.put("100/preview.jpg", "JPG");
  wp.put("400/project.json", JSON.stringify({ type: "video", file: "k.mp4", title: "Koi Pond", preview: "preview.jpg" })); wp.put("400/k.mp4", "VIDEO-KOI"); wp.put("400/preview.jpg", "JPG2");
  return wp; }
function plugin() { const p = new DH("Live Wallpaper"); p.put("main.py", "x"); p.put("plugin.json", '{"name":"Live Wallpaper"}'); p.put("dist/index.js", fs.readFileSync(process.env.ENG || __dirname + "/../src/engine.js", "utf8")); return p; }
const tile = (w, t) => [...w.document.querySelectorAll("#gallery .tile")].find((x) => (x.textContent || "").indexOf(t) >= 0);
const strip = (w, t) => { const x = tile(w, t); const s = x && x.querySelector(".lw-tstat"); return s ? s.textContent : ""; };
const useBtn = (w, t) => [...tile(w, t).querySelectorAll(".foot button")].find((b) => /Use this/.test(b.textContent));
async function idle(w) { for (let i = 0; i < 400; i++) { await sleep(10); if (!w.eval("LW_BUSY")) return; } }
async function setup(withPlugin) { const w = await page(); w.__wp = workshop(); w.__p = withPlugin ? plugin() : null;
  w.eval("wpHandle = window.__wp; pluginHandle = window.__p; LIB = [];"); await w.eval("scanAndRender")(); await sleep(30); return w; }
(async () => {
  // S2: no plugin folder → clear refusal on the card, no download, the tile says "⚠ Not installed" (not spinning)
  { const w = await setup(false); let dl = 0; w.eval("download = function(){ window.__dl = 1; }");
    useBtn(w, "Neon Rain").click(); await idle(w); await sleep(30);
    ok(!w.__dl, "S2 no plugin folder: nothing downloaded");
    ok(/Plugin folder/.test(w.document.getElementById("result").textContent), "S2 the card says to set the Plugin folder (" + w.document.getElementById("result").textContent.slice(0, 60) + ")");
    ok(/Not installed/.test(strip(w, "Neon Rain")), "S2 tile shows ⚠ Not installed (" + strip(w, "Neon Rain") + ")"); }
  // S1a: cancelling the big-video question must not leave the tile spinning on "Installing…"
  { const w = await setup(true); w.eval("videoHandle = async function(){ return { name: 'big.mp4', getFile: async function(){ return { size: 61 * 1048576 }; } }; }"); w.confirm = () => false;
    useBtn(w, "Koi Pond").click(); await idle(w); await sleep(30);
    ok(/^Cancelled/.test(w.document.getElementById("result").textContent.trim()), "S1a (setup) the bake was cancelled");
    ok(!/Installing/.test(strip(w, "Koi Pond")), "S1a cancel → tile not stuck on Installing… (" + strip(w, "Koi Pond") + ")"); }
  // S1b: after a successful install, a later unrelated warning must not stamp "⚠ Not installed" on that tile
  { const w = await setup(true); useBtn(w, "Neon Rain").click(); await idle(w); await sleep(30);
    ok(/Installed/.test(strip(w, "Neon Rain")), "S1b (setup) installed (" + strip(w, "Neon Rain") + ")");
    w.document.getElementById("result").innerHTML = '<span class="warn">Could not read that folder</span>'; await sleep(30);
    ok(!/Not installed/.test(strip(w, "Neon Rain")), "S1b later unrelated warning → installed tile not stamped ⚠ (" + strip(w, "Neon Rain") + ")"); }
  // S13: a second scan started while the first runs: no tile may show a thumbnail the newer scan revoked
  { const w = await page(); w.__wp = workshop(); w.eval("wpHandle = window.__wp; pluginHandle = null; LIB = [];");
    // the first scan reads the folder slowly, the second one fast: the first scan finishes LAST (the race in the audit)
    const real = w.__wp.entries.bind(w.__wp); let calls = 0;
    w.__wp.entries = function () { const slow = calls++ === 0, it = real(); let k = 0; return { [Symbol.asyncIterator]() { return this; }, async next() { if (slow && k++ > 0) await sleep(60); return it.next(); } }; };
    const a = w.eval("scanAndRender")(); await sleep(20); const b = w.eval("scanAndRender")(); await Promise.all([a, b]); await sleep(30);
    const imgs = [...w.document.querySelectorAll("#gallery .tile img")].map((i) => i.getAttribute("src"));
    ok(imgs.length === 2, "S13 two scans → 2 tiles (" + imgs.length + ")");
    ok(imgs.every((u) => !w.__revoked.has(u)), "S13 no tile uses a revoked thumbnail (" + imgs.join(",") + " | revoked " + [...w.__revoked].join(",") + ")"); }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + SEL + "]"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("CRASH", e); process.exit(2); });
