// "A new version is out": asked at most once a day, only when Quick Access is open, and only told. Nothing is installed.
var LW_VERSION = "3.3.0", _lwUp = { at: 0, tag: "" };
function lwNewer(a, b) { var p = function (v) { var m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v)); return m ? m.slice(1).map(Number) : null; }, x = p(a), y = p(b); if (!x || !y) return false; for (var i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }
function lwUpdateCheck() {
  if (settings.updateCheck === false || Date.now() - _lwUp.at < 864e5) return;
  try { var k = JSON.parse(localStorage.getItem("live-wallpaper.update.v1") || "{}"); if (k.at && Date.now() - k.at < 864e5 && Date.now() >= k.at) { _lwUp = k; return; } } catch (e) { }
  var keep = function (tag) { _lwUp = { at: Date.now(), tag: tag }; try { localStorage.setItem("live-wallpaper.update.v1", JSON.stringify(_lwUp)); } catch (e) { } lwPing(); };
  _lwUp.at = Date.now();
  try { fetch("https://api.github.com/repos/seatann-dev/decky-wall/releases/latest", { credentials: "omit", referrerPolicy: "no-referrer" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (r) { keep(String((r && r.tag_name) || "")); }).catch(function () { keep(""); }); } catch (e) { }
}
function lwUpdateRow() {
  if (settings.updateCheck === false || !lwNewer(_lwUp.tag, LW_VERSION)) return [];
  return [J(DFL.PanelSectionRow, { key: "lw-up", children: J(DFL.ButtonItem, { layout: "below", description: "Your picks, favourites and settings are kept.", onClick: function () { try { DFL.Navigation.NavigateToExternalWeb("https://github.com/seatann-dev/decky-wall/releases/latest"); } catch (e) { } lwClose(); }, children: "Decky.wall " + _lwUp.tag + " is out" }) })];
}
