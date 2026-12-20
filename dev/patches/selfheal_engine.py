# Self-heal: a mount whose target has no layout box on two ticks in a row (hidden by a theme, or a section Steam folded)
# is dropped, so the same tick picks again (the video element is reused). Not while paused in-game or the window is hidden.
# Usage: python3 selfheal_engine.py src/engine.js
import sys
p = sys.argv[1]; s = open(p, encoding="utf-8").read()
old = """        if (sp)
            return;
        var _gpNow = lwOnAppPage();"""
assert s.count(old) == 1, s.count(old)
new = """        if (sp)
            return;
        for (var _hi = this.mounts.length - 1; _hi >= 0; _hi--) { var _hm = this.mounts[_hi], _hid = false; try { if (_hm.doc.visibilityState !== "hidden" && !_hm._revealing) { var _hr = _hm.el.getBoundingClientRect(); _hid = !(_hr.width > 0 && _hr.height > 0); } } catch (e) { } _hm._hiddenN = _hid ? (_hm._hiddenN || 0) + 1 : 0; if (_hm._hiddenN < 2) continue; lwLog("target hidden -> pick again " + lwElId(_hm.el)); try { if (_hm.kind === "video" && _hm.media && !_hm._oldMedia) { var _hsm = _hm.media; try { _hsm.remove(); } catch (e) { } _hm.media = null; this._keepSpare(_hsm, _hm); } this.removeMount(_hm); } catch (e) { } this.mounts.splice(_hi, 1); this.pilled = false; } /*LW327:hiddentarget*/
        var _gpNow = lwOnAppPage();"""
open(p, "w", encoding="utf-8").write(s.replace(old, new)); print("patched", p)
