// ==== Wallpaper videos that fail (v3.3.1) ====
// Steam on Linux can keep H.264 (most mp4 files) locked until something calls its own SteamClient.RemotePlay.UnlockH264().
// Until then every such video fails with DECODER_ERROR_NOT_SUPPORTED, while canPlayType still says "probably", and the
// wallpaper's box covered the game art in black. This piece stands next to the wallpaper engine and wraps three of its
// methods; the class itself is not edited (tests/frozen_test.py). When a video fails: the game art comes back, Steam is
// asked to unlock H.264, the video is tried again a few times, and the wallpaper returns once it has a picture.
function lwUnlockH264() { try { var S = (typeof SteamClient !== "undefined") ? SteamClient : window.SteamClient; if (S && S.RemotePlay && typeof S.RemotePlay.UnlockH264 === "function") { S.RemotePlay.UnlockH264(); return true; } } catch (e) { } return false; }
(function () {
  var P = LiveInjector.prototype, WAITS = [300, 1000, 2500, 5000, 15000], make = P._makeMedia, mount = P.mountOne, swap = P._swapMedia;
  function later(win, f, ms) { return ((win && win.setTimeout) || setTimeout)(f, ms); }
  function mountOf(inj, v) { for (var i = 0; i < inj.mounts.length; i++) if (inj.mounts[i].media === v) return inj.mounts[i]; return null; }
  function artBack(inj, m) { try { if (m._bad) return; m._bad = true; m._revealing = true; m.wrap.style.setProperty("visibility", "hidden", "important"); if (m.isImg) m.el.classList.remove("lw-hero-hide"); inj._hideAllHeroes(); } catch (e) { } }
  function artGone(inj, m) { try { if (!m._bad) return; m._bad = false; m._revealing = false; m.wrap.style.removeProperty("visibility"); if (m.isImg && m.el.isConnected && inj.pgOn(inj.focusAppId)) m.el.classList.add("lw-hero-hide"); inj._hideAllHeroes(); inj._rehome(); } catch (e) { } }
  function watch(inj, v, win) {
    v.addEventListener("error", function () {
      if (v.__lwDead || !v.getAttribute("src")) return;   // the engine is done with this one: an emptied src also fires "error"
      v.__lwBad = true; var n = v.__lwTry = (v.__lwTry || 0) + 1, m = mountOf(inj, v); if (m) artBack(inj, m);
      var asked = lwUnlockH264(); lwLog("video error " + (v.error ? v.error.code + " " + String(v.error.message || "").slice(0, 90) : "?") + " try=" + n + " unlockH264=" + asked);
      if (n > WAITS.length) { lwLog("video gave up: the game art stays"); if (m) try { inj.showPill(m.doc, m.win, "Decky.wall: Steam can't play this video"); } catch (e) { } return; }
      later(win, function () { if (v.__lwDead || !v.__lwBad) return; try { if (inj.paused) v.autoplay = false; v.load(); if (!inj.paused) v.play().catch(function () { }); } catch (e) { } }, WAITS[n - 1]);
    });
    v.addEventListener("loadeddata", function () {
      if (v.__lwBad) { v.__lwBad = false; lwLog("video plays after " + v.__lwTry + " tries"); v.__lwTry = 0; }
      var m = mountOf(inj, v); if (m) artGone(inj, m);
    });
  }
  P._makeMedia = function (doc, win) { var v = make.apply(this, arguments); try { if (v && String(v.tagName).toLowerCase() === "video") watch(this, v, win); } catch (e) { } return v; };
  // a failed video that is moved to the next game's art stays hidden there too
  P.mountOne = function () { var r = mount.apply(this, arguments); for (var i = 0; i < this.mounts.length; i++) { var m = this.mounts[i]; if (m.media && m.media.__lwBad) artBack(this, m); } return r; };
  // from a failed video to a web wallpaper: nothing fires "loadeddata" there, so show it after the engine's own 1 s fade-in limit
  P._swapMedia = function () { var self = this, r = swap.apply(this, arguments); this.mounts.forEach(function (m) { if (m._bad && m.kind !== "video") later(m.win, function () { if (m.kind !== "video") artGone(self, m); }, 1000); }); return r; };
})();
// the same for the preview videos on the "Choose wallpaper" page
function lwPreviewError(ev) { try { var v = ev.currentTarget, n = v.__lwTry = (v.__lwTry || 0) + 1; if (n > 3 || !v.getAttribute("src")) return; lwUnlockH264(); setTimeout(function () { try { if (!v.isConnected) return; v.load(); if (v.autoplay) v.play().catch(function () { }); } catch (e) { } }, 400 * n); } catch (e) { } }

