# Decky.wall dev kit

This kit is the source, build and tests for Decky.wall, rebuilt 2026-12-18 after the cloud workspace reset lost the old one. `python3 build.py 3.2.5 OUT` reproduces the v3.2.5 release byte-for-byte: the 4 selectors, and the zip contents.

| Path | What |
|---|---|
| `src/engine.js` | The plugin engine (= `dist/index.js`, unbaked). Edit this. |
| `src/selector-full.html` | The full-page selector → `video-wallpaper-selector.html` + `live-wallpaper-selector.html` |
| `src/selector-showcase.html` | The showcase selector → `index.html` + `docs/index.html` |
| `src/plugin/` | `main.py`, `web-shim.js`, `plugin.json`, `package.json`, `LICENSE` |
| `../converter/` | The Scene Converter (experimental): `scene_converter.py`, `we_tex.py`, the installer |
| `build.py VERSION OUT` | Writes the 4 selectors (engine embedded, `LWV` set) and `Live-Wallpaper-vVERSION.zip`. It checks every selector carries the exact engine. |
| `patches/` | The scripted edits per version (each edit must match exactly once) |
| `archive/` | The previous sources (v3.2.5) |
| `tests/run.sh [engine] [selector] [old-selector]` | Runs every suite, side by side (`JOBS=6`). Needs Node 18+ and `npm install` in `tests/` (jsdom). |
| `tools/publish_check.py REPO` | Before each release: fails on PC paths, emails, key-like strings and web hosts missing from the README's Web host table. Personal words come from `~/.config/decky-wall/personal-words.txt` (kept outside the repo). |
| `tools/real_chrome_check.py BUILD [WORKSHOP_DIR]` | Before a selector build goes to anyone else (Linux, needs Chrome): runs the first visit, a return visit with folders saved by an older version, Reconnect, Use this and the plugin's shared Wallpaper Engine folder in a hidden Chrome with a throwaway profile. Must end with `REAL CHROME CHECK PASS`. |

**Release checklist:** see DECKY-WALL-RELEASE-GUIDE.md. The release needs 3 assets: the zip, `video-wallpaper-selector.html` and `decky-wall-desktop.zip`.

## Suites
- **Engine (real bundle in jsdom):**

  | Suite | Checks |
  |---|---|
  | engine | 39 |
  | apppage | 37 |
  | allgames | 21 |
  | fixes322 | 7 |
  | fallback | 14 |
  | gamepage | 42 |
  | v326engine | 22 |
  | v330 (library, pick, remove, tabs, cursor, button hints, themes, start-up, web fence, shuffle, version line) | 88 |
  | v331video (a video that fails: art back, unlock, retries, giving up, swaps) | 21 |
  | frozen (the wallpaper engine and backend are v3.2.7's, line for line) | 5 |

- **Selector:**

  | Suite | Checks |
  |---|---|
  | selector | 23 |
  | selfix | 9 |
  | v326selector | 9 |
  | v327scene | 23 |
  | v327wp | 57 |
  | v331selector (why no wallpapers show, Chrome refusing the folder) | 10 |
  | mirror (Python, plugin backend) | 11 |
  | serve (Python, plugin backend: list, file servers, stills, options, library file) | 27 |
  | converter (Python: packages, video layers, finding Steam's things, output; needs ffmpeg) | 13 |

- **compare** (`compare.test.js OLD NEW`): runs 7 identical jobs through both selectors' real buttons and compares every byte written. Use it with the same engine in both, to prove a selector-only change bakes identically.
- **Lost in the reset (not rebuilt):** park, rehome, weblook2, slots, qam, layer, webreveal, and the real-Chrome scripts.
