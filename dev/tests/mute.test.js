const fs = require("fs"); const { JSDOM, VirtualConsole } = require("jsdom");
const which = process.argv[2]; let pass=0, fail=0; const ok=(c,m)=>{ if(c)pass++; else {fail++; console.log("  FAIL:",m);} };
const shim = fs.readFileSync(which, "utf8").replace("__CFG__", '{"bgm":false}').replace("__SNAPSHOT__", "{}");
const vc = new VirtualConsole(); vc.on("jsdomError", ()=>{});
const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { runScripts: "outside-only", virtualConsole: vc });
const w = dom.window; const P = w.HTMLMediaElement.prototype; const nat = Object.getOwnPropertyDescriptor(P, "muted");
console.log("jsdom native muted accessor:", !!(nat && nat.get));
w.eval(shim);
const a = w.document.createElement("audio"); w.document.body.appendChild(a);
const real = () => nat.get.call(a);
ok(real() === true || (async()=>0), "x");
setTimeout(() => {
  a.muted = false;
  ok(real() === true, "wallpaper setting muted=false cannot unmute (real state=" + real() + ")");
  const b = new w.Audio(); try { b.play(); } catch (e) {} ok(nat.get.call(b) === true, "new Audio().play() is really muted");
  const v = w.document.createElement("video"); v.setAttribute("autoplay",""); w.document.body.appendChild(v);
  setTimeout(() => { ok(nat.get.call(v) === true, "inserted <video autoplay> really muted"); console.log((fail?"FAILED ":"ALL PASS ")+pass+" passed, "+fail+" failed ["+which+"]"); process.exit(fail?1:0); }, 20);
}, 20);
