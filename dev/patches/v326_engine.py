# v3.2.6 engine changes (from AUDIT-v3.2.5.md, decided with Sea 2026-12-18). Usage: python3 v326_engine.py src/engine.js
# Each edit must match exactly once.
import sys
p = sys.argv[1]; js = open(p, encoding="utf-8").read()
def rep(old, new, n=1):
    global js; c = js.count(old); assert c == n, (c, old[:90]); js = js.replace(old, new)

# E1 timer leak: start() ran tick() before creating its timer; tick's rate switch made a timer that start() then
# overwrote without clearing (2 tick timers from boot, +1 per Enabled off/on, never cleared).
rep('this.tick(); const w = (typeof window !== "undefined" ? window : globalThis); this.rate = 900; this.timer = (w.setInterval || setInterval)(() => this.tick(), 900);',
    'const w = (typeof window !== "undefined" ? window : globalThis); this.rate = 900; this.timer = (w.setInterval || setInterval)(() => this.tick(), 900); this.tick(); /*LW326:startorder*/')

# E4 focus poll 150 ms -> 1 s safety net (the focusin hook does the real work), and re-hook whenever Steam swaps its document
rep('this.focusTimer = (w.setInterval || setInterval)(() => this.focusScan(), 150);',
    'this.focusTimer = (w.setInterval || setInterval)(() => this.focusScan(), 1000); /*LW326:focuspoll*/')
rep('focusScan(){ if(!this._fiDoc){ try{ this._hookFocusIn(); }catch(e){} }',
    'focusScan(){ try{ this._hookFocusIn(); }catch(e){} /*LW326:rehook*/')

# E2/E7 the full-page scan (querySelectorAll("*") + rect per element) runs only when no big <img> exists (Library,
# Store, fallback mode) — at most once every 2 s instead of every tick / DOM burst.
rep('/*LW323:fastcand*/ const out = [];',
    '/*LW323:fastcand*/ if (!this._candSel) { var _tn = Date.now(); if (this._fullAt && _tn - this._fullAt < 2000 && _tn >= this._fullAt) return []; this._fullAt = _tn; } /*LW326:fullthrottle*/ const out = [];')

# E3 the synthetic resize is for cold Game Mode entry only — not every Library/Store visit
rep('if (this._nudgeN === undefined) this._nudgeN = 0;',
    'if (this._everHero) return; /*LW326:nudgeonce*/ if (this._nudgeN === undefined) this._nudgeN = 0;')

# E5 _rehome: look only at <img> of the focused game instead of a full candidate scan on every DOM burst
rep('var cs=this.candidates(), c=null;',
    'var cs=[]; if(/^\\d+$/.test(String(fa))){ var _rs=this._candSel; this._candSel=\'img[src*="\'+fa+\'"]\'; try{ cs=this.candidates(); }catch(e){} this._candSel=_rs; } /*LW326:rehomeq*/ var c=null;')

# E8 a plugin update without a Steam restart kept the old CSS
rep('ensureStyle(d) { if (this.styled.has(d) || d.getElementById(STYLE)) {',
    'ensureStyle(d) { var _ex = d.getElementById(STYLE); if (_ex && _ex.textContent !== HOST_CSS) _ex.textContent = HOST_CSS; /*LW326:cssrefresh*/ if (this.styled.has(d) || _ex) {')

# E9 per-game / Home-default edits made before the backend answered were overwritten by the backend copy
rep('function pgLoad(){', 'var _lwPgPre = null, _lwDefPre; /*LW326:preedits*/\nfunction pgLoad(){')
rep('else { this.pg[this.focusAppId]=val; } pgSave(this.pg); }',
    'else { this.pg[this.focusAppId]=val; } if(!_lwHydrated){ _lwPgPre=_lwPgPre||{}; _lwPgPre[this.focusAppId]=(val==="default")?null:this.pg[this.focusAppId]; } /*LW326:preedits*/ pgSave(this.pg); }')
rep('setAssign(){ this.pg={}; try{ pgSave(this.pg);',
    'setAssign(){ this.pg={}; if(!_lwHydrated) _lwPgPre={__reset:true}; /*LW326:preedits*/ try{ pgSave(this.pg);')
rep('setDefault(id){ try{ if(id==="off") return;',
    'setDefault(id){ try{ if(id==="off") return; if(!_lwHydrated) _lwDefPre=(id==="default"||id==="baked")?"":id; /*LW326:preedits*/')
rep('injector.pg = lwCleanPg(d.pg); } } catch (e) { }',
    'injector.pg = lwCleanPg(d.pg); } if (_lwPgPre && injector) { if (_lwPgPre.__reset) injector.pg = {}; for (var _pk2 in _lwPgPre) { if (_pk2 === "__reset") continue; if (_lwPgPre[_pk2] === null) delete injector.pg[_pk2]; else injector.pg[_pk2] = _lwPgPre[_pk2]; } try { localStorage.setItem(PG_KEY, JSON.stringify(injector.pg)); } catch (e3) { } } /*LW326:preedits*/ } catch (e) { }')
rep('var _dv = (typeof d.def === "string" ? d.def : "");',
    'var _dv = (_lwDefPre !== undefined) ? _lwDefPre : (typeof d.def === "string" ? d.def : ""); /*LW326:preedits*/')
rep('_lwPre = {}; if (_hadPre) lwBEPersistNow(); }',
    '_lwPre = {}; var _hadEd = (!!_lwPgPre || _lwDefPre !== undefined); _lwPgPre = null; _lwDefPre = undefined; if (_hadPre || _hadEd) lwBEPersistNow(); }')

# E15 status pill off for new installs (a saved setting is kept); the debug box only when nothing is baked
rep('enabled: true, pauseInGame: true, showPill: true,', 'enabled: true, pauseInGame: true, showPill: false,')
rep('if (!this.mounts.length && !this._suspend && !this._onApp)\n        this.showDiag();',
    'if (!this.mounts.length && !this._suspend && !this._onApp && !this.has()) /*LW326:diagbaked*/\n        this.showDiag();')

# E10 appids from Steam's /assets/<appid>/ art URLs: 1-3 digit appids (CS2 730, Dota 2 570, TF2 440) gave null,
# or the ?c= timestamp, so per-game picks and focus matching never worked for those games
rep('var m = u.match(/(?:apps|librarycache)\\/(\\d+)/)', 'var m = u.match(/(?:apps|librarycache)\\/(\\d+)/) || u.match(/\\/assets\\/(\\d+)\\//) /*LW326:assetsid*/')

# version text
rep('Decky.wall debug log \\u2014 engine v3.2.5', 'Decky.wall debug log \\u2014 engine v3.2.6')
open(p, "w", encoding="utf-8").write(js); print("ok", p, len(js))
