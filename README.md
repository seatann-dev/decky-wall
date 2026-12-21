<p align="center">
  <img src="./Decky.wall_logo_motion.svg" alt="Decky.wall" width="140">
</p>

<h1 align="center">Decky.wall</h1>

<p align="center">
  Your own <b>Wallpaper Engine</b> wallpapers, playing behind the Steam <b>Game Mode</b> Home screen.<br>
  A <a href="https://github.com/SteamDeckHomebrew/decky-loader">Decky Loader</a> plugin.
</p>

<p align="center">
  <a href="../../releases/latest"><img alt="latest release" src="https://img.shields.io/github/v/release/seatann-dev/decky-wall?label=download&color=4c9ede"></a>
  <img alt="license" src="https://img.shields.io/badge/license-MIT-blue">
  <img alt="Game Mode" src="https://img.shields.io/badge/Steam-Game%20Mode-1b2838">
</p>

<p align="center">
  <a href="#quick-start"><b>Quick start</b></a> ·
  <a href="#everyday-use"><b>Everyday use</b></a> ·
  <a href="#troubleshooting"><b>Troubleshooting</b></a> ·
  <a href="../../issues/new/choose"><b>Report a problem</b></a>
</p>

![Decky.wall demo: live wallpapers behind the Game Mode Home screen](./Decky.wall_demo.gif)

## At a glance

| | Details |
|---|---|
| **Where it plays** | Behind the Steam **Game Mode** Home screen (the gamepad UI, not the KDE desktop) |
| **Wallpapers** | 🎬 **Video**: works &nbsp;·&nbsp; 🌐 **Web**: experimental, many work &nbsp;·&nbsp; 🎨 **Scene**: works once converted to video (converter not public yet) |
| **You need** | [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) · Wallpaper Engine with wallpapers you own · Chrome, Edge, Brave or Vivaldi (not Firefox) |
| **Tested on** | ROG Xbox Ally X (Bazzite): by me · Steam Deck OLED: confirmed by a user · Decky for Windows: reported working by a user, untested by me |
| **Your files** | Ships no wallpapers. It only bakes ones from *your own* Workshop folder, on your own device. Open source (MIT) |

> **New in v3.2.7:** **Scene update**: a scene that has been converted to a looping video can be baked from the selector's **Scene** tab, like any video. See [Scene wallpapers](#scene-wallpapers). v3.2.6 made the plugin **smoother and lighter**. [Changelog](./CHANGELOG.md)

## Quick start

You do steps 1–3 once. After that, changing wallpaper is only step 4.

1. **Set up Decky** *(Game Mode)*<br>
   Install [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader#installation), then turn on **Developer mode**: **⋯ Quick Access → Decky (plug icon) → ⚙ Settings → General → Developer mode ON**.
2. **Download two files** from the [latest release](../../releases/latest)
   - `Live-Wallpaper-vX.Y.Z.zip`: the plugin
   - `video-wallpaper-selector.html`: the tool you pick wallpapers with
3. **Install the plugin** *(Game Mode)*<br>
   **⋯ → Decky → ⚙ Settings → Developer → Install Plugin from ZIP File** → pick the zip. *Install from the ZIP; a copied folder often won't load.*
4. **Pick a wallpaper** *(Desktop Mode)*<br>
   Open `video-wallpaper-selector.html` in Chrome / Edge / Brave, choose your two folders once, then click **Use this** on any wallpaper.
   <details>
   <summary>Where are the two folders?</summary>

   | Folder | Usual path |
   |---|---|
   | Wallpaper Engine Workshop *(read)* | `~/.local/share/Steam/steamapps/workshop/content/431960` |
   | On an SD card | `/run/media/<you>/<card>/steamapps/workshop/content/431960` |
   | Flatpak Steam | `~/.var/app/com.valvesoftware.Steam/.local/share/Steam/steamapps/workshop/content/431960` |
   | The plugin *(read/write)* | `~/homebrew/plugins/Live Wallpaper` |

   `431960` is Wallpaper Engine's Steam app ID; Steam names the folder after it. The selector remembers both folders.

   **Linux + Chrome:** Chrome won't open folders under `~/.local/share`. The plugin (v3.2.7 or later) shares the Workshop folder inside its own folder, so on Linux you only pick the plugin folder. Wallpapers on an SD card can't be shared that way (a different drive): pick their folder with **Wallpaper Engine folder…**, which opens Chrome's upload window (the files stay on your computer).
   </details>
5. **Go back to Game Mode.** The plugin reloads and your wallpaper plays behind Home.<br>
   Nothing showing? **⋯ → Decky → Live Wallpaper → Reload wallpaper.**

> 📺 Prefer video? **NotAGameAddict** made a full walkthrough on a Steam Deck OLED: [How to use Wallpaper Engine wallpapers in Gaming Mode](https://youtu.be/ToB_G86eptU) *(community video)*.

## Everyday use

Everything below is in **⋯ Quick Access → Live Wallpaper**. Nothing needs a re-bake.

| I want to… | Do this |
|---|---|
| Switch wallpaper without leaving Game Mode | Tap a thumbnail in the picker (wallpapers already in your library) |
| Give each game its own wallpaper | See [Per-game wallpapers](#per-game-wallpapers) |
| Use one wallpaper everywhere (smoothest) | Turn **Per-game wallpapers** off |
| Show wallpapers only on games I pick | Turn **Wallpaper on all games** off |
| Also show it on a game's page (the one with Play) | Turn **Wallpaper on game pages** on, then use **Game page position** (per game, or the default) to pick which part of the video shows |
| Adjust the look (live, with Quick Access open) | Fit (video), Dim, Brightness, Zoom, Position X/Y, Reset position |
| Turn it off for a moment | **Enabled** toggle |
| Hide the small status readout | **Status pill** toggle |

**Adding new wallpapers** still happens on the desktop: open the selector → **Use this** (your main wallpaper) or **＋ Library** (for per-game use) → back to Game Mode.

**Desktop launcher (optional, Bazzite / SteamOS desktop):** download [`decky-wall-desktop.zip`](../../releases/latest/download/decky-wall-desktop.zip), extract it, put `decky-wall.desktop` on your Desktop and make it executable (right-click → Properties → Permissions → *Is executable*). One click opens the latest selector in Chrome / Brave / Edge; the first click also adds Decky.wall to your app menu with its icon. Right-click it for What's new, Get the latest version and Report a problem.

## Per-game wallpapers

![Per-game wallpapers: a different wallpaper behind each game](./Decky.wall_pergame_demo.gif)

1. In the selector, click **＋ Library** on each wallpaper you want available.
2. In Game Mode, highlight a game → **Live Wallpaper → Wallpaper for this game** → pick one, **Default**, or **Off**.
3. Scroll Home; the background follows the highlighted game.

Library wallpapers live in the plugin folder (`dist/wp/`) and stream locally, so even big videos start fast. **Reset per-game assignments** clears everything if things get stuck.

## Scene wallpapers

Scene wallpapers use Wallpaper Engine's own renderer, which can't run inside Steam. So Decky.wall plays a **looping video recording** of the scene instead.

1. Convert the scene to a video. Each one goes in its own folder named after its Workshop ID, with a `project.json` of type `video`.
   The converter is **not public yet**. Until it is, the Scene tab shows every scene as *Not converted yet*.
2. In the selector, open the **Scene** tab → **Converted scenes folder…** → pick the folder that holds those video folders.
3. A scene with a video shows **Converted ✓**. Use **Use this** or **＋ Library** as with any video.

A converted scene is a normal video to the plugin. It keeps the scene's Workshop ID, so per-game picks work the same way.

## Troubleshooting

<details>
<summary><b>The Decky icon vanished after switching Desktop ↔ Game Mode a few times</b></summary>

A [known Decky Loader bug](https://github.com/SteamDeckHomebrew/decky-loader/issues/799) with reloading plugins; it happens with any plugin, even with this one painting nothing. Restart Steam (**Steam → Power → Restart**) or run `sudo systemctl restart plugin_loader`. If you re-bake several times in a row, restart Steam between bakes.
</details>

<details>
<summary><b>No wallpaper shows</b></summary>

First time? Make sure you clicked **Use this** in the selector: **＋ Library** only adds a wallpaper to the per-game list and doesn't set your main one. Then open **Live Wallpaper → Reload wallpaper**, check **Enabled** is on, and, if you turned **Wallpaper on all games** off, that this game has a wallpaper picked. Still nothing? Tap **Export debug log** in Quick Access and [report it](../../issues/new?template=bug_report.yml) with `decky-wall-log.txt` from your Desktop.
</details>

<details>
<summary><b>Game art flashes black when moving right on Home</b></summary>

That comes from the CSS Loader theme **Art Hero** with *Hero Appearance → No Hero*. Pick another Hero Appearance (for example Full Screen Hero or Wide Hero). It also happens with this plugin turned off.
</details>

<details>
<summary><b>A web wallpaper looks wrong or stays black</b></summary>

Web support is experimental: some wallpapers rely on Wallpaper Engine features a browser doesn't have. Try **Customize** in the selector, or pick a video wallpaper.
</details>

<details>
<summary><b>The Wallpaper Engine tile itself never gets a wallpaper</b></summary>

Expected. Wallpaper Engine is an app, not a game, so its tile has no background layer to sit behind. Every real game works normally.
</details>

<details>
<summary><b>Do I need this or the KDE Wallpaper Engine plugin?</b></summary>

[`catsout/wallpaper-engine-kde-plugin`](https://github.com/catsout/wallpaper-engine-kde-plugin) does the **KDE desktop**; Decky.wall does **Game Mode**. They work side by side.
</details>

## Privacy & permissions

Decky.wall has no accounts, no tracking and no analytics. Your wallpapers never leave your device.

| Permission / access | Why | When it's asked | Can I say no? |
|---|---|---|---|
| **Wallpaper Engine folder** (read) | List your wallpapers and read the one you pick | When you click **Wallpaper Engine folder…** in the selector (on Linux the selector reads it through the plugin folder instead) | Yes, but then nothing can be baked |
| **Plugin folder** (read + write) | Copy the wallpaper in and write `dist/index.js` (the old one is kept as `index.js.bak`) | When you click **Plugin folder…** | Yes, but then **Use this** and **＋ Library** can't install |
| **Converted scenes folder** (read) | Find converted scene videos by Workshop ID | When you click **Converted scenes folder…** in the Scene tab | Yes: scenes stay *Not converted yet* |
| **The plugin in Steam** (via Decky) | Reads the Steam Home screen to place the wallpaper and see which game is highlighted. Saves its settings to `settings.json` in Decky's data folder. Links Steam's Wallpaper Engine Workshop files into its own folder (`dist/workshop/431960`: hard links, so no extra disk space; refreshed every 5 minutes) so the selector can read them on Linux, and saves the link counts to `workshop-mirror.json` there. It never changes or moves a Workshop file; uninstalling removes only the links | When you install it | Uninstall it in Decky |

The selector keeps a few things in the browser's own storage, on this device only:
- your three folders,
- the name of the wallpaper you last installed,
- display choices (light/dark, background, layout, and whether you closed the desktop-launcher offer).

| Web host | What for | Sends |
|---|---|---|
| fonts.googleapis.com, fonts.gstatic.com | The selector page's font (IBM Plex Sans) | A normal font request (your IP address and browser type, like any web page) |
| github.com | Links in the selector (changelog, releases, report a problem); opened only when you click one | Nothing until you click |
| seatann-dev.github.io | The optional desktop launcher opens the latest selector page here | A normal page request |

The plugin itself makes **no internet requests**. It talks only to Decky on your own device (`localhost`).

**Web wallpapers are the exception.** A web wallpaper you bake is its author's web page, and it runs inside Steam. It can load things from its author's own sites, just as it can in Wallpaper Engine. Video wallpapers, including converted scenes, contact nothing.

**The debug log** is written only when you tap **Export debug log**. It goes to Decky's data folder and to your Desktop, and is never sent anywhere. It holds:
- the local time and time zone,
- your plugin settings and per-game picks (Steam app IDs),
- the current wallpaper (its file address in the plugin folder, or a web wallpaper's title),
- your library's wallpaper IDs,
- the highlighted game's ID and name,
- Steam page paths,
- where Steam's game art sits on screen,
- the plugin's recent events (mounts, focus changes, timings).

It holds no account details, passwords or file contents.

## How this was made (AI disclosure)

- **Code:** written by Claude (Anthropic's AI) in chat, at my direction.
- **Me:** the idea, the design, every decision, and all the testing.
- **Tested on:** ROG Xbox Ally X (Bazzite), in daily use since July 2026. 287 automated checks (13 suites) run the real plugin and selector code in a simulated browser before each release.
- **Online:** the selector loads its font from Google Fonts, and github.com opens only when you click a link. The plugin contacts nothing, though a web wallpaper you bake may contact its author's sites. No accounts, no tracking.
- **Status:** tested on my own device plus user reports (see *Tested on* above). Please tell me what breaks: [open an issue](../../issues/new/choose).

The full source is in this repo under [`dev/`](./dev): the plugin and selector sources, the build script and every test.

## Credits

- [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader): the plugin loader this runs on.
- [IBM Plex Sans](https://github.com/IBM/plex): the selector's font, SIL Open Font License 1.1, served by Google Fonts.
- [Wallpaper Engine](https://store.steampowered.com/app/431960/Wallpaper_Engine/): wallpapers belong to their Workshop authors. Decky.wall ships none; it only uses the ones in your own Workshop folder.

## Feedback & testing

Found a bug, have an idea, or just want to say it works on your device? **[Open an issue](../../issues/new/choose)**: there are short forms for bugs, ideas and general feedback. Reports from Steam Deck LCD, Legion Go and other handhelds are especially welcome.

---

<p align="center"><a href="./CHANGELOG.md">Changelog</a> · MIT License · Made by <a href="https://github.com/seatann-dev">seatann-dev</a></p>
