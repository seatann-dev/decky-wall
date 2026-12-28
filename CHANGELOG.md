# Changelog

## v3.3.1 — No more black screen (2026-12-28)
- **Fixed: Home went black instead of showing the wallpaper** (Steam Deck). Steam on Linux can keep H.264, the format of most MP4 files, locked after it starts, and then every such video fails. The plugin now shows the game's art right away, asks Steam to unlock H.264, and brings the wallpaper back once it plays. A video Steam can't play at all leaves the game's art instead of a black box.
- The preview videos on the **Choose wallpaper** page do the same.
- **Selector: it says why no wallpapers show up.** With a plugin older than the selector it now asks you to update the plugin, instead of showing nothing. And if Chrome refuses the plugin folder (Chrome from the Discover store), it shows the one command that allows it.
- **The wallpaper engine itself is still v3.2.7's, unchanged.** The fix is a separate piece next to it.
- **Tested on** a Steam Deck LCD (SteamOS) and a ROG Xbox Ally X (Bazzite), with videos made to fail on purpose. The recovery from a real H.264 lock is not proven: Steam keeps the unlock once it has it, so the lock didn't come back on either device.
- **How to update:** install the new zip. Wallpapers you put in with the desktop selector (**Use this** or **＋ Library**) are inside the old plugin folder and go with it; add them again from **Choose wallpaper → Videos**.

## v3.3.0 — Choose wallpapers in Game Mode (2026-12-24)
- **Your library, right where you open the plugin.** Quick Access → Live Wallpaper starts with all the wallpapers in your library. **A** uses one, **X** removes it. Removing one that is in use asks first and says where; the wallpaper itself stays in Steam.
- **Choose wallpaper** opens a full page for the controller: **Library**, then **Videos**, **Web** and **Scenes**, with everything on the device.
  - The highlighted video plays behind the page. **A** uses it, **X** adds it to your library or removes it, **Y** has more, **L1/R1** switch tabs.
  - Four themes for the page: Black, Glass (the highlighted wallpaper stays bright behind it), Grey and Steam blue.
  - Button hints with the pictures of the controller you use, on the page and above your library.
  - Search, sorting, and **Blur mature previews**. Web wallpapers' own options (colours, sliders, switches) can be changed there.
  - Finds every Steam library, SD cards included. Your own MP4 and WebM files work too, without Wallpaper Engine: put them in `~/Videos/Decky.wall`, or add a folder.
- **The wallpaper engine itself is v3.2.7's, unchanged.** Choosing is a separate piece on top; a test compares every line.
- **The Scene Converter is here (experimental, a separate download).** It turns the scenes you subscribe to into looping videos on your own device, with your own Wallpaper Engine, and they show up under **Scenes**. About 2 minutes each; some scenes may fail. See [Scene wallpapers](./README.md#scene-wallpapers).
- **The library and your picks survive plugin updates.** They play straight from the Workshop, nothing is copied into the plugin. Everything you already use (Home default, per-game picks) is put in the library when you update.
- **Web wallpapers are fenced off.** They play from an address of their own, so a wallpaper's page can't reach Decky, your other files or your videos. That includes ones baked earlier.
- **Shuffle my library:** a different main wallpaper every day, or each time the device wakes. Your own choice comes back when you turn it off.
- **A line when a new version is out.** Asked at most once a day, only when you open the panel, and it only tells you. There is a switch to turn it off.
- **Fixed:** **Use this** in the desktop selector did nothing you could see when a Home default was set in Quick Access. The newest choice now wins.
- **How to update:** install the new zip (the selector alone doesn't bring the new page). Copies made earlier with **＋ Library** in the selector are inside the old plugin folder and go with it; add those wallpapers again from **Videos**. Web wallpapers you customised in the selector need their options set once more.

## v3.2.7 — Scene update (2026-12-19)
- **Scene wallpapers can now be used once converted to video.** The selector's **Scene** tab has a new **Converted scenes folder…** button.
  - Pick the folder that holds converted scene videos (one folder per Workshop ID). Each scene with a video shows **Converted ✓** and bakes like any video, with **Use this** or **＋ Library**.
  - A converted scene keeps its Workshop ID, so per-game picks work as usual. Scenes without a video show *Not converted yet*.
  - The converter itself is not public yet.
- **The wallpaper comes back by itself when its spot gets hidden.** During Steam's sales, Home's What's New can show a big banner for a moment. If the wallpaper landed on it and a theme then hid that section (for example one that hides Home's tabs), the wallpaper stayed invisible until you left Home. It now notices within about 3 seconds and moves back to the game art.
- **The Wallpaper Engine folder works again in Chrome on Linux.** Chrome now refuses folders under `~/.local/share` ("can't open this folder because it contains system files"), and Steam keeps Wallpaper Engine's folder there. The plugin now shares that folder inside its own folder (`dist/workshop/431960`, hard links, so no extra disk space; refreshed every 5 minutes), and on Linux the selector reads it from there. So both folders are remembered again: **Reconnect saved folders** shows your wallpapers. Without it (an older plugin, or the selector on another computer), **Wallpaper Engine folder…** opens Chrome's upload-folder window: Chrome asks to upload the files, but they stay on your computer.
- **The plugin's other code is the same as v3.2.6** (new version number, author name and store description).
- **How to update:** on Linux, install the new zip first, so **Reconnect saved folders** shows your wallpapers (reinstalling a plugin replaces its folder, so re-add your library after). Then re-bake with the new selector (**Use this**). Settings are kept. Without the new zip the selector still works: **Wallpaper Engine folder…** opens the upload window.
- **README:** new sections on scene wallpapers, privacy and permissions (every folder, web host and what the debug log holds), how it was made, and credits.

## v3.2.6 — Smoother and lighter (2026-12-18)
- **Lighter on battery.** The plugin checks which game is selected once a second instead of several times a second, does fewer full-page scans away from Home, and no longer leaves extra timers running in the background over time.
- **Counter-Strike 2, Dota 2 and Team Fortress 2 now get per-game wallpapers.** Games with short Steam IDs weren't recognized before.
- **Works with Steam's December 2026 update.** Steam moved game art to a new address; the plugin finds it again (including the blurred background on game pages). And if Steam keeps a game listed as running after you quit it, the wallpaper still comes back.
- **Changes you make right after Steam starts are kept** (per-game picks and the Home default), and a plugin update applies its new look without restarting Steam.
- **The status pill is off for new installs.** If you already turned it on or off, your choice is kept.
- **Selector fixes:** no more stuck "Installing…" after Cancel, no wrong "⚠ Not installed" on an installed wallpaper, and backups use far less memory. **Use this** now asks for the plugin folder first (the download-only install could lose your per-game picks).
- **Re-bake with the new selector to get this.** Settings are kept. Installing the new zip is optional (only its version number and engine changed).

## v3.2.5 — Wallpaper on game pages (2026-11-05)
- **New "Wallpaper on game pages" switch** in Quick Access. Turn it on and the wallpaper also plays on a game's page (the one with the Play button), not just on Home. Off by default, so nothing changes unless you want it. Thanks to MessatsuMaster on Reddit for asking.
- **Game page position:** a game's page shows a wide strip of art, so a slider picks which part of the video shows there (top, middle, bottom). Each game can keep its own position; games without one use the default slider. **Use default for this game** removes a game's own position. Video wallpapers only.
- Home's Zoom and Position are not used on game pages (they are set for the full screen). Dim and Brightness still are.
- **Selector:** after a successful install on a Linux desktop, a small box offers the Decky.wall desktop launcher (one-click icon for the selector). It asks once: **Get launcher** or **No thanks** is remembered.
- **Re-bake with the new selector to get this.** No settings reset. Installing the new zip is optional (only its version number and engine changed).

## v3.2.4 — Smoother moves between games (2026-11-04)
- **No more flash of the game's own art** when you move onto a game that has a wallpaper. The plugin now reacts to the move straight away instead of checking a few times a second.
- **No flicker with per-game wallpapers.** When Steam swaps in the next game's art, the playing wallpaper moves onto it right away. Before, it stayed on the old art until Steam removed it, then restarted.
- **Wallpapers resume instantly.** Moving to a game that shows its own art, or opening a game's page, now pauses the wallpaper and keeps it ready for 60 seconds instead of unloading it, so coming back doesn't reload it.
- **Re-bake with the new selector to get this.** The plugin zip only changes its version number, so reinstalling it is optional if you already have v3.2.3.

## v3.2.3 — Live adjusting, web wallpaper polish, debug log (2026-11-04)
- **Adjust your wallpaper live.** The wallpaper now stays visible while Quick Access is open, so you can watch Dim, Brightness, Zoom and Position change as you move them. (Before, opening Quick Access could make the plugin think another game was selected and hide the wallpaper.)
- **Web wallpapers can be adjusted too:** Dim, Brightness, Zoom and Position now work on web wallpapers, not just video. (Fit stays video-only.)
- **Smoother web wallpapers:** lowering Brightness no longer runs an extra filter over the whole page every frame (same look, less work), and a web wallpaper fades in once it has drawn, instead of flashing black while it loads.
- **Steadier placement:** during Steam's fade between games the wallpaper now lands on the new game's art, not the one fading out, and finding the art takes far less work on each change.
- **Export debug log:** a new button in Quick Access saves `decky-wall-log.txt` to your Desktop. Attach it to a bug report.
- **Selector:** "Installing…" / "✓ Installed" / "⚠ Not installed" now shows right on the wallpaper you clicked (the old message was at the bottom of the page), and a **✓ Installed** badge marks your current wallpaper. The moving maze background is smoother, and a **Background** button turns it off.
- Includes everything from v3.2.2.
- **Install the new zip** (needed for Export debug log), then **re-bake with the new selector**. No settings reset.
- Tip: if a game's art goes black for a moment when you move right on Home, check the CSS Loader theme *Art Hero*: its "No Hero" setting causes that, not this plugin.

## v3.2.2 — Wallpaper only where you want it, cleaner game pages, easier feedback (2026-11-03, pulled; ships in v3.2.3)
- **New "Wallpaper on all games" switch** in Quick Access. Turn it off and only the games you pick get a wallpaper; every other game (and Home with nothing selected) shows its normal art. A new **Main wallpaper** option puts your baked wallpaper on chosen games. Thanks to MessatsuMaster on Reddit for the idea.
- **Game pages show Steam's own art.** Opening a game (the page with the Play button) hides the wallpaper; it comes back on Home.
- **Lighter on battery:** no more full-page rescans on every scroll in the Library or Store while no wallpaper is showing.
- **More reliable settings:** saving keeps retrying if the plugin's backend is slow, and an unreadable settings file is never overwritten.
- Fixes: a big video removed while loading no longer stays in memory; the right wallpaper is kept after a restart; the "0 layers mounted" box no longer sticks after you disable the plugin.
- **Selector:** search (press `/`), grid/list view, a 1-2-3 step guide, a close button on the result card, and a **Feedback** link plus a pre-filled **Report this problem on GitHub** link under any error.
- **Safer selector:** it only accepts the real Live Wallpaper folder, waits for a running bake before you change folders, never shows an empty library mid-read, and refuses a very large video when no plugin folder is set (instead of risking a browser crash).
- **Re-bake with the updated selector to get this.** No settings reset. Installing the new zip is optional.

## v3.2.1 — Smoother scrolling, safer bakes, truly silent web wallpapers (2026-10-12)
- **The wallpaper now appears right away when you enter Game Mode**, even if Home opens on a tile with no background art (non-Steam shortcuts, emulators, launchers) — no more moving left/right to "wake it up".
- **No more restart/flicker when scrolling between games.** The wallpaper keeps playing when Steam swaps a game's background art, and identical wallpapers never reload.
- **New "Per-game wallpapers" toggle** in the Quick Access Menu. Off = one wallpaper everywhere (smoothest); the picker tiles then change that one wallpaper. On = per-game as before.
- **Your per-game library can no longer be wiped by a bake** — the selector re-reads the library from the plugin before every change, and loads it as soon as the page opens.
- **A failed bake keeps your current wallpaper** — the new one is written first, the old one is removed only after the switch succeeds.
- **Settings are protected at boot** — if the backend answers slowly, nothing is saved until your real settings have loaded, so they can't be overwritten with defaults. Changes you make in the meantime are kept.
- **Quick Access sliders show your saved values right after a restart.** "Reset per-game assignments" now survives a restart.
- **Web wallpapers are truly silent** (the previous mute didn't take effect for folder-served wallpapers). Background-music mode still plays.
- Pause-in-game is respected when the wallpaper swaps during a game; less background work (battery) while a game runs; picker tiles no longer confuse the focused-game detection.
- Safer selector: wallpaper titles and file names are handled safely, large web wallpapers can be your Home default, one bake at a time, thumbnails refresh, removing a library item also removes its thumbnail, and a broken wallpaper folder no longer empties the gallery.
- **Re-bake with the updated selector to get this.** No settings reset. (Installing the new zip is optional — it hardens the on-device settings saver; reinstalling a plugin replaces its folder, so re-add your library after.)

## v3.2.0 — In-Game-Mode wallpaper picker + settings that persist (2026-07-14)
- **Switch wallpapers from inside Game Mode.** The plugin's Quick Access panel now shows a **thumbnail picker** of your library wallpapers — tap one and the Home background swaps live, no Desktop trip and no re-bake. (Loading *new* wallpapers still uses the desktop selector once; day-to-day switching is now instant and in-place.)
- **Set a Home default from the picker**, and keep per-game assignments — a toggle chooses whether a tap sets your Home default or the wallpaper for the focused game.
- **Your settings now survive a restart.** Home default, per-game assignments, and the look sliders (dim, brightness, zoom, position) are saved on-device and restored on launch. This also fixes the long-standing issue where Quick Access tweaks reset after switching modes.
- **Thumbnails** are generated automatically when you add a wallpaper to your library (a poster frame for video, the wallpaper's own preview for web).
- **Re-bake with the updated selector to get this.** No settings reset. *(First launch after upgrading: set your Home default and per-game once more — earlier picks weren't truly saved by older builds.)*

## v3.1.0 — Web wallpapers now folder-served + Video/Web/Scene tabs (2026-07-12)
- **Web wallpapers render far more reliably.** A web wallpaper now serves its whole folder locally and mounts the real files, instead of squashing everything into one inlined file. Complex web wallpapers — module scripts, workers, saved-page sites, heavy asset folders — that used to show black now render. The old inline method stays as an automatic fallback.
- **Per-game web wallpapers get the same treatment** — interactive/complex ones (e.g. generative-art wallpapers) now work when assigned to individual games too.
- **New Video / Web / Scene tabs** in the picker so you can see what type each wallpaper is at a glance. Scene wallpapers are shown but stay unsupported (only Video and Web can be baked).
- **Web options** (in the Web tab): optional *fake audio* (drive a visualizer) and *fake mouse* (auto-animate interactive wallpapers), plus **bundle a music track** that plays behind Home and makes visualizers react to it.
- **Cold-boot fix:** the wallpaper now appears on its own when you enter Game Mode from a cold boot, instead of staying blank until you toggle it once. (Confirmed on a real power-cycle.)
- **Re-bake your wallpaper** to get this build. **No settings reset** — saved tweaks and per-game library are preserved.

> **Known issue (not the plugin):** re-baking several times in one session can make Decky vanish from the Quick Access Menu — a [Decky Loader bug](https://github.com/SteamDeckHomebrew/decky-loader/issues/799) with Desktop↔Game-Mode reloads that affects any plugin (it happens even with a do-nothing build). Restart Steam or `sudo systemctl restart plugin_loader` to recover. Normal single-bake use is unaffected. See the README.

## v3.0.8 — Scene wallpapers are flagged, not silently hidden (2026-07-09)
Selector-only — no re-install needed, just re-open the selector.
- **The picker now tells you when it skips Scene wallpapers.** Scene-type wallpapers aren't supported (only Video and Web are), and the picker used to just hide them — so if you downloaded new Scene wallpapers, they'd quietly not show up and it looked like a refresh/cache bug. Now a note at the top of the gallery says how many were hidden and why.
- No plugin change; the `.zip` is v3.0.7 with a version bump.

## v3.0.7 — Large videos load fast now (2026-07-09)
- **Big speed-up for large video wallpapers.** Baked videos used to be embedded whole and had to be fully decoded before anything showed — slow, and large ones could fail to load. Now the selector writes your baked video as a real file and the plugin **streams** it locally (the same way the per-game library already worked), so it starts almost immediately, even for large videos. **Re-bake with the updated selector to get this.**
- Rolls in the v3.0.6 fixes (hero bleed-through + the earlier large-video load failure).
- No settings reset.

## v3.0.6 — Fix: hero bleed-through + faster first load (2026-07-09)
- **Fixed game background art showing through the wallpaper on some games.** Games with custom artwork or non-Steam-game shortcuts can have *two* hero-image layers stacked; the plugin only hid one, so the second painted over your wallpaper. Now every game hero image is disabled while a wallpaper is active — no more bleed-through. Also clears the "Wallpaper Engine capsule shows no wallpaper" case.
- Capsule tiles, icons, and logos are untouched — only the full-screen hero art is hidden, and only while a wallpaper is on.
- **Faster first appearance after a reload.** The baked video is now decoded early at startup and cached, instead of being processed only once the background slot is found — so the wallpaper shows sooner.
- Lighter, too: the hero hide is a single CSS rule instead of a per-frame scan.
- Re-bake to apply (the plugin engine changed). **No settings reset** — saved tweaks and per-game library preserved.

## v3.0.5 — Status pill + Steam-themed selector (2026-07-06)
- **New "Status pill" toggle** in the Quick Access Menu — hide the on-screen status popup entirely. Turning it off removes the pill immediately (the diagnostic box still appears if the wallpaper ever fails to mount, so you can still troubleshoot).
- **Restyled pill** — the status pill is now a small, always-on readout pinned to the **top-left** corner (compact white, square corners) instead of a large centered pill that faded after a few seconds. It stays put so you can glance at the active wallpaper / focus / on–off state anytime.
- **Selector opens in the Steam theme by default** — the desktop gallery/selector now defaults to the Steam-blue look (was light). Cosmetic only; you can still switch to light or dark.
- **The desktop selector is now named `video-wallpaper-selector.html`** (was `live-wallpaper-selector.html`). One consistent name everywhere — same tool.
- Re-bake to apply (the plugin engine changed). **No settings reset** — your saved tweaks and per-game library are preserved.

## v3.0.4 — Smooth per-game crossfade (2026-07-04)
- **Per-game wallpaper switching is now a smooth crossfade.** When you scroll between games that have different wallpapers, the video dissolves in place instead of flashing — no black blink. Turning a game's wallpaper **Off** cleanly shows that game's own art. Re-bake to apply (the plugin engine changed this time).

## v3.0.3 — Reset per-game assignments (2026-07-04)
- **New "Reset per-game assignments" button** in the plugin's Quick Access Menu — clears all your per-game wallpaper choices in one tap for a clean slate (handy if any got stuck from earlier versions). Re-bake to get the button.

> **Known limitation:** the **Wallpaper Engine app's own capsule** on Home won't show a wallpaper — it's an app, not a game, so it doesn't expose the standard background layer the plugin mounts onto. Every actual game works.

## v3.0.2 — Silent wallpapers (2026-07-04)
Bug-fix release (selector-only — re-bake to apply). No changes to core features.
- **Wallpapers are now completely silent.** Video wallpapers were already muted; web wallpapers could play their own audio behind the Home screen. Every web wallpaper is now muted at bake time — HTML5 `<audio>`/`<video>`, `new Audio()`, and the Web Audio API are all silenced. A wallpaper never makes a sound.
- Added a build-time guard so a web wallpaper cannot be baked without the audio mute in place.

## v3.0.1 — Per-game library reliability (2026-07-03)
Bug-fix release. The plugin itself is unchanged; all fixes are in the desktop selector (rebake to apply).
- **Fixed a crash when building a per-game library** — the selector wrote the library list using character positions but cut the file by byte positions, so a non-ASCII character earlier in the file corrupted `dist/index.js` and Decky failed to load (`SyntaxError: Unexpected token`). Now byte-accurate.
- **Baking a Default wallpaper no longer wipes your library** — Default bakes now preserve the current per-game library instead of resetting it.
- **Hardened web-wallpaper inlining** — inlined scripts containing `</script>` can no longer break the page.
- **Safety guardrail** — the selector now syntax-checks every bake before writing; a bad bake fails on the desktop with a clear message instead of shipping a broken plugin to your device.
- The desktop selector is now named **`live-wallpaper-selector.html`**.

## v3.0.0 — Per-game wallpapers (2026-07-03) 🎮
The big one: **a different wallpaper behind each game.**
- **Per-game library** — in the gallery, add several of your own wallpapers (video *or* web) to a library, then assign any of them to individual games right from the Quick Access Menu. Scroll Home and the background swaps to each game's wallpaper; unassigned games show your Default; **Off** shows the game's own art.
- **Loaded from the plugin folder** — library wallpapers live as files in `dist/wp/` and are served locally (no re-baking your big default when you add one). Video and web both supported.
- **Accurate focus detection** — the plugin reads the *actually-focused* game capsule instead of the lagging background image, so the right wallpaper shows with no off-by-one flicker.
- Settings and saved tweaks are preserved.

## v2.4.2 — Deck bug fixes (2026-07-02)
Fixes from Steam Deck tester reports 🙏
- **Wallpaper no longer covers the Quick Access Menu / whole screen at boot** — the wallpaper layer's z-index was lowered so it stays *behind* the UI instead of painting over it.
- **Flicker when hovering between games significantly reduced** — the hero/game art is now hidden with a persistent CSS rule that survives Steam's re-renders (instead of an inline style Steam kept overwriting), plus a faster re-mount.
- No settings reset.

## v2.4.1 (2026-07-02)
- **"Reset position"** button in the video controls (zoom → 100, X/Y → 0).
- **Streaming bake** in the selector — 