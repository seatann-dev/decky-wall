# Decky.wall Scene Converter (experimental): design

Date: 2026-12-21. Status: design approved by Sea ("OK experimental", for everyone, not only his Ally).
Branch: `scene-converter` (from `v3.2.7-scene-update` 1e388fa). Ships in the release after v3.2.7.

## Why

Wallpaper Engine (WE) scene wallpapers need WE's own renderer, which cannot run inside Steam. Since v3.2.7 the
selector plays a scene once it has been converted to a looping video (Scene tab → **Converted scenes folder…**),
but the converter only exists as a lab pipeline inside Claude's container (`~/Downloads/Decky.wall/scene-lab/`).
The README says "The converter is not public yet", so for every other user the Scene tab shows *Not converted yet*.
This makes the converter something any Decky.wall user on Linux can run. Sea's call: label it **experimental**,
because it runs WE outside Steam, some scenes fail, and it is slow.

## Goals

- One launcher in Desktop Mode's app menu: **Decky.wall Scene Converter (experimental)**.
- It converts every subscribed scene that has no video yet into `~/Videos/Decky.wall scenes/<workshop id>/`,
  the layout the selector's Converted scenes folder already reads.
- Nothing appears on the user's screen except the converter's own progress window, and no sound plays.
- The converter never writes into the user's WE install, the Workshop folders, Steam's folders or other plugins.
  (Steam itself records Wallpaper Engine as played while it converts; see Steam below.)
- Running it again converts only new scenes. Stopping it halfway leaves no broken output.
- It ends with a plain list: converted, failed (with the reason), already done.
- "Experimental" appears in the README, the converter's window and the selector's Scene tab.

## Non-goals

- Rendering scenes live in Game Mode.
- Windows (Decky for Windows) and Macs. Linux only.
- Fixing scenes that WE itself cannot run under Proton (3852512843 "Neuro" crashes WE every time).
- Choosing scenes, per-scene settings, or a quality/size slider.
- Running from Game Mode.

## Anti-goals (a failure even if the videos come out)

- Shipping any WE file, any Workshop file or any rendered video. Everything stays on the user's machine.
- Writing into the WE install folder, the Workshop folder, any Steam folder, or any other plugin's folder.
- Needing sudo, a container, or a download at run time.
- A WE window, a "Wallpaper Engine has crashed" box or audio reaching the user's desktop or speakers.
- Deleting or overwriting a user's file. Output goes to new folders only; an existing `<id>` folder is left alone.

## What is known (measured)

The lab pipeline (scene-lab, 2026-12-19) made the 28 videos Sea uses (`scene-lab/scene-videos-v2.sha256`).
On 2026-12-21 its two hard dependencies on Claude's container were tested on the Ally's own Bazzite:

- **Hidden screen without sway:** `gamescope --backend headless -W 1920 -H 1080 -w 1920 -h 1080 --expose-wayland --
  Xwayland :97 -geometry 1920x1080 -fullscreen -noreset` gives a GPU screen (radeonsi/RADV on the Radeon 890M,
  DRI3 and Present present). `ffmpeg -f x11grab` records it at the full 30 fps (600 frames in 20 s).
  Bazzite has gamescope 3.17.0 and Xwayland 26.0.99.
- **Valve's own Proton:** the WE copy under `Proton 11.0` (proton-11.0-3) rendered Bunk (2134765860) and the
  puppet scene Lucy (3521337568) correctly on that screen. GE-Proton10-32 did as well (Bunk, similarity 0.993 to the
  lab video). One scene took 1 min 52 s, including restarting WE.

Other facts the builder needs, all from the lab:

- WE must be restarted for every scene (`FRESH=1`): switching scenes in one WE process freezes or crashes it.
- WE's Safe Start window covers the scene unless `safemode` is `false` in the copy's `config.json`.
- Scene settings: `-properties` on `openWallpaper` is ignored. Send `-control applyProperties -properties
  RAW~(json)~END` through a `.bat` file (Wine argv quoting breaks the JSON), twice: before and about 7 s after the
  window is sized. `liveoff.py` + `props.py` build that JSON (live clocks, media and visualizers off).
- The WE window (`-playInWindow LWTEST -width 1920 -height 1080 -borderless`) must be forced to 1920x1080 at 0,0.
- Video layers never draw under Proton (Media Foundation + keyed-mutex shared textures). `tools/mksheet.py`
  (`FMT=dxt1`, frames from ffmpeg's `hap` encoder) + `tools/repack.py` rewrite each video texture as WE's
  animated-sheet texture and add `SPRITESHEET:1` to its material. All 5 video scenes render this way.
- Loop: `make_loop.sh` (2 s cross-fade, libx264 crf 18, faststart). Packaging: `package.sh` writes
  `<id>/{<id>-scene.mp4, project.json (type video, source.workshopid), preview.*}`.
- WE install is 2.3 GB. Workshop items can sit in any Steam library (`libraryfolders.vdf`; see `we_sources()` in
  `dev/src/plugin/main.py`).
- The selector's folder picker on Linux Chrome refuses `~/.local/share` but accepts `~/Videos`.
- The Ally's host Python (3.15) has neither `numpy` nor `lz4`; the lab's `seam.py` (numpy) and `mksheet.py`
  (`lz4.block`) cannot run there as they are. Host tools present: gamescope, Xwayland, ffmpeg (libx264 and hap
  encoders), xdotool, pulseaudio, konsole, kdialog, zenity. SteamOS may lack ffmpeg and xdotool.
- WE writes into its own folder (`config.json`, `log.txt`, `config_backups/`), so a hard-linked copy would let
  those writes land in the real install. Sea's home is btrfs, where `cp --reflink` copies are instant and take no space.
- **Steam records the runs:** WE runs with `SteamAppId=431960` while Steam is open, and Steam logged it as played
  (LastPlayed = the 2026-12-21 16:05 test run). Friends see "Playing Wallpaper Engine" while it converts.
- `Proton 11.0`'s `toolmanifest.vdf` asks Steam to run it inside Steam Linux Runtime 4 (`require_tool_appid`
  4183110). The 2026-12-21 test ran `proton run` directly, still with the lab's GE-only `extra-libs` (libvpx) on
  `LD_LIBRARY_PATH`.
- Widget scenes cannot be told apart from normal ones by their settings (Three-Body uses the same setting types as
  Day/Night), so the converter does not try to skip them.

## Approaches considered

1. **Real WE under Proton on a hidden gamescope screen** (chosen). Exact picture, puppets and 3D included.
   Needs the user's own WE, a Valve Proton and about 2 minutes a scene.
2. **linux-wallpaperengine** (the open-source renderer, used first in the lab). Needs no WE, but puppets, 3D and
   many effects come out wrong (Lucy invisible, Dysphoria a pink square). Rejected for quality.
3. **The lab's container (sway headless).** Works, but every user would have to install a container. Rejected.

Sea approved approach 1 as part of the design ("OK experimental").

## Design

### What the user does and sees

1. Download `decky-wall-scene-converter.zip` from the release, unzip it, run `install.sh` in it. That copies the
   converter to `~/.local/share/decky-wall-converter/app/` and adds the app-menu launcher. No sudo.
2. In Desktop Mode, with Steam running, open **Decky.wall Scene Converter (experimental)**. A terminal window
   (Konsole) opens:

   ```
   Decky.wall Scene Converter (experimental)
   Wallpaper Engine ✓   Proton 11.0 ✓   gamescope ✓   ffmpeg ✓
   12 scenes: 2 already converted, 10 to do (about 20 minutes). Keep this window open.
   [1/10] Lucy (3521337568) ........... converted, 14 MB
   [2/10] Neuro (3852512843) .......... failed: Wallpaper Engine crashed
   ...
   [10/10] Bunk (2134765860) .......... converted, 9 MB
   Done: 9 converted, 1 failed, 2 already done.
   Videos are in ~/Videos/Decky.wall scenes
   Next: in the selector, Scene tab → Converted scenes folder… → pick that folder.
   Press Enter to close.
   ```

   The first run adds one line, "Preparing a private copy of Wallpaper Engine (first run only)".
   A missing tool stops the run before any work, naming what is missing and what it is for.
3. Closing the window or pressing Ctrl+C stops WE and the hidden screen; finished scenes stay, the current one is
   discarded.

### How it works

- **Language:** Python 3 standard library, plus the lab's shell steps ported into it. No pip modules.
- **Preflight:** find the WE install (`appmanifest_431960.acf` in any library), the Workshop folders (all libraries),
  a Valve Proton (newest of `Proton 11.0`, `Proton 10.0`, `Proton - Experimental` in any library;
  `DWC_PROTON=/path` overrides), gamescope, Xwayland, ffmpeg with `libx264` and `hap`, and that Steam is running.
- **Private WE copy:** `~/.local/share/decky-wall-converter/we/` is a `cp --reflink=auto` copy of the install
  (copy-on-write on btrfs: instant, no extra space; a plain 2.3 GB copy on other filesystems, said in the window
  first). Never hard links. Its `config.json` gets `safemode: false`. Refreshed when WE updates (`version.json`
  or a file's size changed). Its own Proton prefix:
  `~/.local/share/decky-wall-converter/pfx/`.
- **Starting Proton:** the way Steam does it: inside the Steam Linux Runtime that the Proton's
  `toolmanifest.vdf` names (part of Steam, not something the user installs), with plain `proton run` as the fallback
  when that runtime is missing. No `extra-libs`. The builder proves both on the Ally before choosing the default.
- **Hidden screen:** gamescope headless + full-screen Xwayland on the first free display number, as measured
  above. Started once per run, stopped at the end and on any exit (signal handlers).
- **Silence:** WE gets no reachable audio server (`PULSE_SERVER` and `PIPEWIRE_REMOTE` pointing at nothing).
  The lab needed a private PulseAudio only for WE's native video playback, which the sprite-sheet conversion
  replaces. If WE will not start without audio, fall back to the lab's private null-sink PulseAudio.
- **Per scene:** if its `scene.pkg` holds video textures, run the ported mksheet/repack into
  `~/.local/share/decky-wall-converter/work/<id>/` → start WE fresh → open the scene in the hidden window → apply
  the live-widgets-off settings → size the window (X11 calls through `ctypes` on libX11, so xdotool is not needed)
  → wait 12 s → record 20 s with x11grab → check WE and its window are still alive and the recording is not black
  or a single flat colour → make the 2 s cross-fade loop → write the output folder.
- **Output:** written to `~/Videos/Decky.wall scenes/.<id>.partial/`, renamed to `<id>/` only when complete, so a
  stopped run never leaves a half folder. A scene with an existing `<id>` folder counts as already done.
  `project.json` as `package.sh` writes it, with the description naming the converter instead of scene-lab.
- **Log:** `~/.local/share/decky-wall-converter/log/<date>.txt`, one line per scene with the failure reason.

### Steam

WE keeps its Steam identity (its licence check may need it), so Steam shows "Playing Wallpaper Engine" and adds
playtime while the converter runs. Accepted (my call, 2026-12-21); the README and the converter window say so.

### Devices

- **Size:** always 1920x1080, the size Workshop video wallpapers are made at; Decky.wall already fills other screens
  (Steam Deck 1280x800, Legion Go 2560x1600) with such videos. (My call.)
- **Steam Deck (SteamOS):** has gamescope and Xwayland but probably no ffmpeg. The converter does not bundle ffmpeg
  (a static build adds about 80 MB and GPL source obligations). Preflight names it as missing; the README says
  Steam Deck is untested and needs ffmpeg installed first. (My call; bundling is the alternative if Sea wants it.)

### Labels and docs

- README, Scene wallpapers section: replace "The converter is not public yet" with install and use steps, an
  **Experimental** note and the known limits (needs your own Wallpaper Engine and Steam running, Linux only, about
  2 minutes a scene, some scenes fail, live clocks and music visualizers become still pictures).
- Selector Scene tab: its text says scenes are converted with the Scene Converter (experimental) and links to that
  README section. This is a selector change, so it goes through the usual patch, tests and real-Chrome check.
- CHANGELOG entry for the release that ships it.

### Testing

- Unit tests (`dev/tests/`), run by `run.sh`: scene listing across libraries, Proton and WE discovery from fake
  Steam trees, the private copy never writing outside its folder and keeping `config.json` a separate file,
  `safemode` edit, `.partial` → `<id>` rename and skip-if-exists, the LZ4 replacement and sheet header against
  `mksheet.py`'s output for the same input, `project.json` contents.
- On the Ally: convert all 31 scenes into a test folder; confirm no window on the desktop and no sound; confirm
  the WE install folder (with its `config.json` and `log.txt`) and the Workshop folders are byte-identical before and
  after (sha256 lists).
- **Bar for shipping** (my call): a side-by-side sheet (lab frame | converter frame) for each of the 28 scenes with a
  lab video, checked by eye: same scene, no missing or grey layers. No number threshold: moving scenes score low
  while correct (Lucy 0.71). Neuro failing is accepted. Any other failure is fixed or listed in the README as known.
  The 3 scenes without a lab video (Media Player, Pixels, Day/Night) go to Sea, who decides whether they stay.
- First-run check with an empty `~/.local/share/decky-wall-converter/` (new copy, new prefix).

## Calls left to the builder

- LZ4 without the `lz4` module: either an uncompressed texture (if WE's format flag allows it) or a
  literals-only LZ4 block written in Python. Pick whichever WE loads; prove it on a video scene.
- The "recording is black or flat" thresholds.
- Whether WE needs Steam running (every lab run had Steam open). If it does not, drop that preflight check.
- Whether a fresh Proton prefix needs any redistributable for WE; the lab prefixes did not get any by hand.
- Release number and whether the plugin zip changes (the plugin itself needs no change for this).
- Which files WE writes at run time beyond `config.json`, `log.txt` and `config_backups/` (crash dumps).
