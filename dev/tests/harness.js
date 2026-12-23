// Executes the REAL engine bundle inside jsdom with Decky/Steam stubs. Usage: makeEnv(enginePath, opts)
const fs = require("fs"); const { JSDOM } = require("jsdom");
function makeEnv(file, opts = {}) {
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { runScripts: "outside-only", pretendToBeVisual: true, url: opts.noLS ? undefined : "http://localhost/" });
  const w = dom.window; const U = require("util"); w.TextDecoder = U.TextDecoder; w.TextEncoder = U.TextEncoder; const MP = w.HTMLMediaElement.prototype; MP.play = function(){ return Promise.resolve(); }; MP.pause = function(){}; MP.load = function(){};
  const calls = []; const store = { file: opts.file === undefined ? null : opts.file };
  const backend = opts.backend || {
    settings_load: () => store.file === null ? Promise.resolve("{}") : Promise.resolve(store.file),
    settings_save: (blob) => { store.file = blob; return Promise.resolve(true); },
  };
  w.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit = {
    connect: () => ({ _version: 2, ...(opts.api || {}), call: (m, ...a) => { calls.push([m, a.length, a[0]]); const f = backend[m]; return f ? f(...a) : Promise.reject("nomethod"); } }) };
  const el = (t, p) => ({ t, p });
  w.SP_REACT = { createContext: () => ({}), createElement: (...a) => a, useState: (v) => [v, () => {}], useEffect: (f) => { try { f(); } catch (e) {} }, useRef: (v) => ({ current: v }), useMemo: (f) => f() };
  w.SP_JSX = { jsx: el, jsxs: el, Fragment: "F" };
  w.DFL = { ButtonItem: "B", DropdownItem: "D", Field: "F", PanelSection: "PS", PanelSectionRow: "PR", SliderField: "S", ToggleField: "T", findSP: () => null, getGamepadNavigationTrees: () => [], Router: { MainRunningApp: opts.running ? { appid: 1 } : null, WindowStore: null } };
  let src = fs.readFileSync(file, "utf8");
  src = src.replace(/export \{ index as default \};/, "");
  src = src.replace("__LW_HEAD__", opts.head || "__LW_HEAD__").replace("__LW_MEDIA__", opts.media || "__LW_MEDIA__");
  if (opts.lib) src = src.replace(/var LW_LIB_B64="[^"]*";/, 'var LW_LIB_B64="' + Buffer.from(JSON.stringify(opts.lib)).toString("base64") + '";');
  src += `\n;window.__T={ parseAppId, lwKeyOf: typeof lwKeyOf!=='undefined'?lwKeyOf:(p)=>'k'+Math.random(), lwCleanSettings: typeof lwCleanSettings!=='undefined'?lwCleanSettings:(o)=>o, lwCleanPg: typeof lwCleanPg!=='undefined'?lwCleanPg:(o)=>o, lwBEApply, lwBEBlob, lwBEPersistNow, inj:()=>injector, settings:()=>settings, hyd:()=>_lwHydrated, tries:()=>typeof _lwHydTries!=='undefined'?_lwHydTries:0, index, apply, Content, lwPick: typeof lwPick!=="undefined"?lwPick:null, LwPicker: typeof LwPicker!=="undefined"?LwPicker:null, lwView: typeof lwView!=="undefined"?lwView:null, lwStatus: typeof lwStatus!=="undefined"?lwStatus:null, lwItemsLoad: typeof lwItemsLoad!=="undefined"?lwItemsLoad:null, lwOpen: typeof lwOpen!=="undefined"?lwOpen:null, LWP: typeof LWP!=="undefined"?LWP:null, lwShuffle: typeof lwShuffle!=="undefined"?lwShuffle:null };`;
  if (opts.before) opts.before(w);
  w.eval(src);
  return { w, T: w.__T, calls, store, dom };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { makeEnv, sleep };
