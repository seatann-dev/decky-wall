// v3.2.2 selector review fixes.
const fs = require("fs"); const { JSDOM, VirtualConsole } = require("jsdom"); const { DH } = require("./fsa");
const SEL = process.argv[2]; let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function page(picker) { const vc = new VirtualConsole(); vc.on("jsdomError", () => {});
  const dom = new JSDOM(fs.readFileSync(SEL, "utf8"), { runScripts: "dangerously", url: "http://localhost/", virtualConsole: vc, beforeParse(w) { const U = require("util"); w.TextDecoder = U.TextDecoder; w.TextEncoder = U.TextEncoder;
    w.showDirectoryPicker = picker || (async () => { throw new Error("no"); }); w.confirm = () => true; w.alert = () => {}; w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null; } });
  await sleep(150); return dom.window; }
(async () => {
  // plugin folder check
  { const other = new DH("CSS Loader"); other.put("plugin.json", JSON.stringify({ name: "CSS Loader" }));
    const w = await page(async () => other); await w.eval("pickPlugin")(); await sleep(20);
    ok(w.eval("pluginHandle") === null, "another plugin's folder is refused"); ok(/CSS Loader/.test(w.document.getElementById("result").textContent), "message names the wrong plugin");
    const parent = new DH("plugins"); const w2 = await page(async () => parent); await w2.eval("pickPlugin")(); await sleep(20);
    ok(w2.eval("pluginHandle") === null && /plugin\.json/.test(w2.document.getElementById("result").textContent), "a folder without plugin.json (e.g. the parent) is refused");
    const good = new DH("Live Wallpaper"); good.put("plugin.json", JSON.stringify({ name: "Live Wallpaper" })); good.put("dist/index.js", 'var LW_LIB_B64="";');
    const w3 = await page(async () => good); await w3.eval("pickPlugin")(); await sleep(20);
    ok(w3.eval("pluginHandle") === good, "the real Live Wallpaper folder is accepted (jsdom has no IndexedDB, so the status chip is not checked here)"); }
  // busy guard on folder pickers / resume / customize
  { let asked = 0; const w = await page(async () => { asked++; throw new Error("x"); });
    w.eval("LW_BUSY = true"); await w.eval("pickPlugin")(); await w.eval("pickWp")(); await w.eval("resume")();
    ok(asked === 0 && /Busy/.test(w.document.getElementById("result").textContent), "pickers + resume refused while a bake runs");
    const c = { id: "1", title: "W", type: "web", meta: { general: { properties: { a: { type: "bool", value: true } } } } };
    await w.eval("editWeb")(c); ok(!w.document.getElementById("lwcust"), "customize refused while busy");
    w.eval("LW_BUSY = false"); await w.eval("editWeb")(c); await w.eval("editWeb")(c);
    ok(w.document.querySelectorAll("#lwcust").length === 1, "opening customize twice keeps one form"); }
  // libRead never exposes an empty library mid-read
  { const w = await page(); const p = new DH("Live Wallpaper"); p.put("dist/index.js", 'var LW_LIB_B64="' + Buffer.from(JSON.stringify([{ id: "a", name: "A", file: "wp/a.mp4" }])).toString("base64") + '";');
    w.__p = p; w.eval("pluginHandle = window.__p; LIB = [{id:'old'}];"); const pr = w.eval("libRead")(); const mid = w.eval("LIB.length"); await pr;
    ok(mid === 1 && w.eval("LIB.length") === 1 && w.eval("LIB[0].id") === "a", "LIB swapped once, never emptied mid-read"); }
  // big video without the plugin folder: refused instead of building a huge download
  { const w = await page(); const d = new DH("9"); d.put("project.json", "{}"); d.put("v.mp4", "x");
    const f = d.get("v.mp4"); f.getFile = async () => ({ size: 200 * 1048576, name: "v.mp4" });
    let dl = 0; w.eval("download = function(){ window.__dl = 1; }");
    await w.eval("use")({ id: "9", title: "Big", type: "video", dirH: d, meta: { file: "v.mp4" } });
    // v3.2.6: "Use this" now always needs the plugin folder, so the refusal comes earlier and names the folder (was "too big")
    ok(!w.__dl && /Plugin folder/.test(w.document.getElementById("result").textContent), "200 MB video with no plugin folder -> clear refusal, no download"); }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed [" + SEL + "]"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("CRASH", e); process.exit(2); });
