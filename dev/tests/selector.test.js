const fs = require("fs"); const { JSDOM, VirtualConsole } = require("jsdom"); const { DH } = require("./fsa");
const SEL = process.argv[2]; let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL:", m); } };
const b64 = (s) => Buffer.from(s, "utf8").toString("base64");
const libOf = (js) => { const m = /var LW_LIB_B64="([^"]*)";/.exec(js || ""); return m ? (m[1] ? JSON.parse(Buffer.from(m[1], "base64").toString("utf8")) : []) : null; };
const TPL = fs.readFileSync(process.env.ENG || __dirname + "/../src/engine.js", "utf8") /* engine the selector must carry */;
function oldBaked(lib) { return TPL.replace(/var LW_LIB_B64="[^"]*";/, 'var LW_LIB_B64="' + b64(JSON.stringify(lib)) + '";').split("__LW_HEAD__").join(b64(JSON.stringify({ type: "video", title: "old" }))).split("__LW_MEDIA__").join("http://localhost:1337/plugins/Live%20Wallpaper/dist/wp/_default.mp4?v=1"); }
async function page() {
  const vc = new VirtualConsole(); vc.on("jsdomError", () => {});
  const html = fs.readFileSync(SEL, "utf8");
  const dom = new JSDOM(html, { runScripts: "dangerously", url: "http://localhost/", virtualConsole: vc, beforeParse(w) {
    const U = require("util"); w.TextDecoder = U.TextDecoder; w.TextEncoder = U.TextEncoder; w.showDirectoryPicker = async () => { throw new Error("no"); };
    w.confirm = () => true; w.alert = () => {}; w.URL.createObjectURL = () => "blob:x"; w.URL.revokeObjectURL = () => {}; w.HTMLCanvasElement.prototype.getContext = () => null; } });
  await new Promise((r) => setTimeout(r, 150));
  const w = dom.window; w.eval("captureVideoThumb = async function(){ return false; };");
  return w;
}
function plugin(lib) { const p = new DH("Live Wallpaper"); p.put("main.py", "x"); p.put("dist/index.js", oldBaked(lib)); p.put("dist/wp/_default.mp4", "OLDVIDEO"); p.put("dist/wp/_dw/index.html", "<html></html>"); p.put("dist/wp/aaa.mp4", "A"); p.put("dist/wp/aaa.jpg", "AJ"); p.put("dist/wp/bbb/index.html", "<p>b</p>"); return p; }
const LIB2 = [{ id: "aaa", name: "A", file: "wp/aaa.mp4", type: "video" }, { id: "bbb", name: "B", file: "wp/bbb/index.html?v=1", type: "web" }];
function videoCard(title) { const d = new DH("123"); d.put("project.json", JSON.stringify({ type: "video", file: "clip.mp4", title })); d.put("clip.mp4", "NEWVIDEO"); return { id: "123", title, type: "video", dirH: d, meta: JSON.parse(d.text("project.json")) }; }
function webCard(file, html, title) { const d = new DH("456"); d.put("project.json", JSON.stringify({ type: "web", file, title: title || "web" })); if (html != null) d.put(file, html); d.put("img/a.png", "PNG"); return { id: "456", title: title || "web", type: "web", dirH: d, meta: JSON.parse(d.text("project.json")) }; }
(async () => {
  // H1: stale in-memory library (startup never read it) must NOT wipe the on-disk library on bake
  { const w = await page(); const p = plugin(LIB2); w.__p = p; w.eval("pluginHandle = window.__p; LIB = [];");
    const XSS = '<img src=x onerror="window.__pwned=1">';
    await w.eval("use")(videoCard(XSS));
    const lib = libOf(p.text("dist/index.js"));
    ok(lib && lib.length === 2, "H1: library survives a bake with stale LIB (got " + JSON.stringify(lib) + ")");
    const res = w.document.getElementById("result");
    ok(!res.querySelector("img"), "H2: title not injected as HTML in result");
    ok((res.textContent || "").indexOf("<img") >= 0, "H2: title shown as text");
    const idx = p.text("dist/index.js"); const mm = /wp\/(_default[^"?]*)\?v=/.exec(idx);
    ok(mm && p.get("dist/wp/" + mm[1]) && p.text("dist/wp/" + mm[1]) === "NEWVIDEO", "new video written + referenced");
    ok(!p.get("dist/wp/_default.mp4") && !p.get("dist/wp/_dw"), "old Home media cleaned AFTER success");
    ok(p.get("dist/wp/aaa.mp4") && p.get("dist/wp/bbb/index.html"), "library media untouched");
  }
  // M9: failed web bake keeps the current Home wallpaper working
  { const w = await page(); const p = plugin(LIB2); w.__p = p; w.eval("pluginHandle = window.__p; LIB = [];");
    const before = p.text("dist/index.js");
    await w.eval("use")(webCard("missing.html", null));
    ok(p.text("dist/wp/_default.mp4") === "OLDVIDEO", "M9: old Home video still present after failed bake");
    ok(p.text("dist/index.js") === before, "failed bake left index.js untouched");
    const wpList = p.list("dist/wp"); ok(!wpList.some((n) => /^_dw.+/.test(n)), "no half-copied _dw* folder left: " + wpList);
  }
  // web serve: head injection, doctype fallback, URL encoding, nested entry
  { const w = await page(); const p = plugin(LIB2); w.__p = p; w.eval("pluginHandle = window.__p; LIB = [];");
    await w.eval("use")(webCard("a#b.html", "<!doctype html><html><header>h</header><head><title>t</title></head><body>x</body></html>"));
    const idx = p.text("dist/index.js"); const m = /dist\/wp\/(_dw[^/]*)\/([^"?]*)\?v=/.exec(idx);
    ok(m && m[2] === "a%23b.html", "URL path-encodes # (" + (m && m[2]) + ")");
    const served = m && p.text("dist/wp/" + m[1] + "/a#b.html");
    ok(served && served.indexOf("<head><script>") >= 0 && served.indexOf("<header><script>") < 0, "shim injected after <head>, not <header>");
    ok(libOf(idx).length === 2, "library preserved on web bake");
    ok(!p.get("dist/wp/_default.mp4"), "old video cleaned after web success");
  }
  { const w = await page(); const p = plugin([]); w.__p = p; w.eval("pluginHandle = window.__p; LIB = [];");
    await w.eval("use")(webCard("index.html", "<!DOCTYPE html><p>no head</p>"));
    const m = /dist\/wp\/(_dw[^/]*)\/index\.html/.exec(p.text("dist/index.js")); const served = m && p.text("dist/wp/" + m[1] + "/index.html");
    ok(served && /^<!DOCTYPE html><script>/.test(served), "no <head>: shim goes after the doctype (no quirks mode)");
  }
  // busy guard
  { const w = await page(); const p = plugin(LIB2); w.__p = p; w.eval("pluginHandle = window.__p; LIB = [];");
    const u = w.eval("use"); const a = u(videoCard("one")), b = u(videoCard("two")); await Promise.all([a, b]);
    const vids = p.list("dist/wp").filter((n) => /^_default/.test(n)); ok(vids.length === 1, "busy guard: one bake at a time (" + vids + ")");
  }
  // library add / remove: ids, cache-bust, thumbnail cleanup, stale LIB protection
  { const w = await page(); const p = plugin(LIB2); w.__p = p; w.eval("pluginHandle = window.__p; LIB = [];");
    const c = videoCard("Def"); c.id = "default"; await w.eval("libAdd")(c);
    let lib = libOf(p.text("dist/index.js")); const it = lib.find((x) => x.name === "Def");
    ok(lib.length === 3, "libAdd with stale LIB keeps existing items (" + lib.length + ")");
    ok(it && it.id === "wdefault", "reserved id 'default' renamed (" + (it && it.id) + ")");
    ok(it && /\?v=\d+$/.test(it.file) && it.tv, "library video cache-busted + thumb version");
    const c2 = videoCard("cjk"); c2.id = "壁纸"; await w.eval("libAdd")(c2); await w.eval("libAdd")(c2);
    lib = libOf(p.text("dist/index.js")); ok(lib.filter((x) => x.name === "cjk").length === 1, "non-latin id is stable (no duplicates)");
    w.eval("LIB = [];"); await w.eval("libRemove")("aaa");
    lib = libOf(p.text("dist/index.js")); ok(lib.length === 3 && !lib.some((x) => x.id === "aaa"), "libRemove with stale LIB removes only that item (" + lib.length + ")");
    ok(!p.get("dist/wp/aaa.mp4") && !p.get("dist/wp/aaa.jpg"), "libRemove deletes media + thumbnail");
  }
  // gallery: hostile titles / broken project.json
  { const w = await page(); const wp = new DH("431960");
    wp.put("1/project.json", JSON.stringify({ type: "video", file: "v.mp4", title: "<b id=evil>x</b>" })); wp.put("1/v.mp4", "v");
    wp.put("2/project.json", "null"); wp.put("3/project.json", JSON.stringify({ type: "web", file: "index.html", title: 42 })); wp.put("3/index.html", "<p>");
    w.__wp = wp; w.eval("wpHandle = window.__wp;"); await w.eval("scanAndRender")(); await new Promise((r) => setTimeout(r, 50));
    const g = w.document.getElementById("gallery");
    ok(!w.document.getElementById("evil"), "H2: gallery title not rendered as HTML");
    ok(g.querySelectorAll(".tile").length >= 1, "gallery still renders with a null project.json + numeric title (" + g.querySelectorAll(".tile").length + " tiles)");
  }
  console.log((fail ? "FAILED " : "ALL PASS ") + pass + " passed, " + fail + " failed  [" + SEL + "]"); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("CRASH", e); process.exit(2); });
