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
| **Wallpapers** | 🎬 **Video**: works &nbsp;·&nbsp; 🌐 **Web**: experimental, many work &nbsp;·&nbsp; 🎨 **Scene**: works once converted to video |
| **You need** | [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) · Wallpaper Engine with wallpapers you subscribe to, or your own MP4/WebM videos |
| **Tested on** | ROG Xbox Ally X (Bazzite) and Steam Deck LCD (SteamOS): by me · Steam Deck OLED: confirmed by a user · Decky for Windows: reported working by a user, untested by me |
| **Your files** | Ships no wallpapers. It plays ones from *your own* Workshop folders and video folders, on your own device. Open source (MIT) |

> **New in v3.3.1:** no more black Home on the Steam Deck when Steam can't play a video: the game's art comes back, and the wallpaper returns once it plays. **New in v3.3.0:** **Choose wallpapers in Game Mode**, with the controller: keep a library of the ones you like, pick and remove them right in Quick Access, and browse every video, web and converted scene wallpaper on the device. No desktop, no browser, nothing copied. [Changelog](./CHANGELOG.md)

## Quick start

You do steps 1–3 once. All of it happens in Game Mode.

1. **Set up Decky**<br>
   Install [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader#installation), then turn on **Developer mode**: **⋯ Quick Access → Decky (plug icon) → ⚙ Settings → General → Developer mode ON**.
2. **Download `Live-Wallpaper-vX.Y.Z.zip`** from the [latest release](../../releases/latest).
3. **Install it**<br>
   **⋯ → Decky → ⚙ Settings → Developer → Install Plugin from ZIP File** → pick the zip. *Install from the ZIP; a copied folder often won't load.*
4. **Choose a wallpaper**<br>
   **⋯ → Decky → Live Wallpaper → Choose wallpaper** → open **Videos**, **Web** or **Scenes**, highlight one to preview it, press **A** to use it. It joins your library, which is what Live Wallpaper shows first from then on.

Every wallpaper you subscribe to in Wallpaper Engine shows up by itself, from every Steam library, SD cards included. Your own MP4 and WebM files do too: put them in `~/Videos/Decky.wall`, or add another folder with **Own videos** on that page.

<details>
<summary>On the wallpaper page</summary>

| Button | Does |
|---|---|
| **A** | Use it, for your main wallpaper or for the game you came from. It joins your library |
| **X** | Add it to your library, or remove it. If it is in use, it asks first. The wallpaper itself stays in Steam |
| **Y** | More: use for the game, preview or change a web wallpaper's options, open its Workshop page |
| **L1 / R1** | Next tab: Library, Videos, Web, Scenes |

**Theme** switches the page's colours: Black, Glass, Grey or Steam blue. **Blur mature previews** hides pictures that Workshop marks as questionable or mature.
</details>

<details>
<summary>The desktop selector (optional)</summary>

`video-wallpaper-selector.html` from the release still works in Chrome, Edge, Brave or Vivaldi (not Firefox). You need it only to add background music, fake audio or a fake mouse to a web wallpaper. Open it, choose your folders once, then click **Use this** or **＋ Library**.

| Folder | Usual path |
|---|---|
| Wallpaper Engine Workshop *(read)* | `~/.local/share/Steam/steamapps/workshop/content/431960` |
| On an SD card | `/run/media/<you>/<card>/steamapps/workshop/content/431960` |
| Flatpak Steam | `~/.var/app/com.valvesoftware.Steam/.local/share/Steam/steamapps/workshop/content/431960` |
| The plugin *(read/write)* | `~/homebrew/plugins/Live Wallpaper` |

`431960` is Wallpaper Engine's Steam app ID; Steam names the folder after it. **Linux + Chrome:** Chrome won't open folders under `~/.local/share`, so there you only pick the plugin folder: the plugin shares the Workshop folder inside its own. If Chrome says it can't open that folder (Chrome from the Discover or Bazaar store), allow it once in a terminal, then close every Chrome window and open the selector again: `flatpak override --user --filesystem=~/homebrew/plugins com.google.Chrome`. For wallpapers on an SD card, use **Wallpaper Engine folder…**.

A plugin update removes what the selector copied into the plugin folder. Wallpapers chosen in Game Mode are not affected.
</details>

> 📺 Prefer video? **NotAGameAddict** made a full walkthrough on a Steam Deck OLED: [How to use Wallpaper Engine wallpapers in Gaming Mode](https://youtu.be/ToB_G86eptU) *(community video)*.

## Everyday use

Everything below is in **⋯ Quick Access → Live Wallpaper**. Nothing needs a re-bake.

| I want to… | Do this |
|---|---|
| Pick one from my library | It is right at the top: **A** uses it, **X** removes it |
| Add more | **Choose wallpaper** → Videos, Web or Scenes |
| Get a different one by itself | **Shuffle my library**: every day, or each time it wakes |
| Give each game its own wallpaper | See [Per-game wallpapers](#per-game-wallpapers) |
| Use one wallpaper everywhere (smoothest) | Turn **Per-game wallpapers** off |
| Show wallpapers only on games I pick | Turn **Wallpaper on all games** off |
| Also show it on a game's page (the one with Play) | Turn **Wallpaper on game pages** on, then use **Game page position** (per game, or the default) to pick which part of the video shows |
| Adjust the look (live, with Quick Access open) | Fit (video), Dim, Brightness, Zoom, Position X/Y, Reset position |
| Turn it off for a moment | **Enabled** toggle |
| Hide the small status readout | **Status pill** toggle |

**Desktop launcher (optional, Bazzite / SteamOS desktop):** download [`decky-wall-desktop.zip`](../../releases/latest/download/decky-wall-desktop.zip), extract it, put `decky-wall.desktop` on your Desktop and make it executable (right-click → Properties → Permissions → *Is executable*). One click opens the latest selector in Chrome / Brave / Edge; the first click also adds Decky.wall to your app menu with its icon. Right-click it for What's new, Get the latest version and Report a problem.

## Per-game wallpapers

![Per-game wallpapers: a different wallpaper behind each game](./Decky.wall_pergame_demo.gif)

1. Highlight a game on Home, then open **Live Wallpaper**. With **Set as Home default** off, choosing is for that game.
2. Pick a wallpaper from your library. **Y** also offers *Show its own art* and *Back to the main wallpaper*.
3. Scroll Home; the background follows the highlighted game.

**Wallpaper for this game** in Quick Access lists your library too. **Reset per-game assignments** clears everything if things get stuck.

## Scene wallpapers

Scene wallpapers use Wallpaper Engine's own renderer, which can't run inside Steam. So Decky.wall plays a **looping video recording** of the scene instead.

**The Scene Converter (experimental)** makes those videos on your own device:

1. In Desktop Mode, download [`decky-wall-scene-converter.zip`](../../releases/latest/download/decky-wall-scene-converter.zip), extract it, and run `install.sh` in it (right-click → *Run in Konsole*, or `sh install.sh`). No sudo.
2. With Steam running, open **Decky.wall Scene Converter (experimental)** from the app menu. It converts every scene you subscribe to that has no video yet, about 2 minutes each, and says what worked.
3. In Game Mode: **Choose wallpaper → Scenes**.

<details>
<summary>What to expect</summary>

- It runs **your own Wallpaper Engine** under Valve's Proton, on a hidden screen: no window, no sound. It uses a private copy, so your Wallpaper Engine and its settings stay as they are. Nothing is downloaded or uploaded.
- It needs Wallpaper Engine, **Proton 11.0** or 10.0 (Steam → Library → Tools), `gamescope`, `Xwayland` and `ffmpeg` with H.264. Bazzite has the last three. **Tested only on Bazzite, on an AMD handheld.** SteamOS may lack `ffmpeg`; the converter says what is missing.
- Steam shows you playing Wallpaper Engine while it works, and counts the time.
- Some scenes fail. They are listed, and tried again next time. Clocks, music bars and other live parts are hidden where the scene has a switch for them, because a video can't be live.
- Videos are 1920×1080, 18 seconds, looped with a soft fade. They go to `~/Videos/Decky.wall scenes`, one folder per scene.
- To remove it: `sh ~/.local/share/decky-wall-converter/app/uninstall.sh`. Your videos stay.
</details>

Already have videos of scenes? Put each in `~/Videos/Decky.wall scenes/<Workshop ID>/`, with a `project.json` of type `video`. A scene without a video says *Needs converting*.

A converted scene is a normal video to the plugin. It keeps the scene's Workshop ID, so per-game picks work the same way.

## Troubleshooting

<details>
<summary><b>The Decky icon vanished after switching Desktop ↔ Game Mode a few times</b></summary>

A [known Decky Loader bug](https://github.com/SteamDeckHomebrew/decky-loader/issues/799) with reloading plugins; it happens with any plugin, even with this one painting nothing. Restart Steam (**Steam → Power → Restart**) or run `sudo systemctl restart plugin_loader`. If you re-bake several times in a row, restart Steam between bakes.
</details>

<details>
<summary><b>No wallpaper shows</b></summary>

Open **Live Wallpaper** in Quick Access and pick one from your library. Then try **Reload wallpaper**, check **Enabled** is on, and, if you turned **Wallpaper on all games** off, that this game has a wallpaper picked. Still nothing? Tap **Export debug log** in Quick Access and [report it](../../issues/new?template=bug_report.yml) with `decky-wall-log.txt` from your Desktop.
</details>

<details>
<summary><b>Game art flashes black when moving right on Home</b></summary>

That comes from the CSS Loader theme **Art Hero** with *Hero Appearance → No Hero*. Pick another Hero Appearance (for example Full Screen Hero or Wide Hero). It also happens with this plugin turned off.
</details>

<details>
<summary><b>A web wallpaper looks wrong or stays black</b></summary>

Web support is experimental: some wallpapers rely on Wallpaper Engine features a browser doesn't have. Press **Y** on it and try **Wallpaper options**, or pick a video wallpaper.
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
| **Wallpaper folders** (read) | The plugin lists your Workshop wallpapers (every Steam library), `~/Videos/Decky.wall`, `~/Videos/Decky.wall scenes` and folders you add, and plays them from where they are. It never changes, moves or copies them | When you install the plugin; other folders when you add them | Remove an added folder under **Own videos** |
| **Two local addresses** (`127.0.0.1`, ports 41430 and 41431 or any free ones) | How Steam's own screen gets the files. Read-only, reachable only from this device, and every address holds a random key that changes at each start. Web wallpapers use a separate one, so they can reach neither Decky nor your videos | When you install the plugin | Uninstall it in Decky |
| **Scene Converter** (separate, optional) | Runs a private copy of your Wallpaper Engine in `~/.local/share/decky-wall-converter` to record scenes, and writes videos to `~/Videos/Decky.wall scenes`. It never writes into Wallpaper Engine, the Workshop or a Steam folder | When you install and open it | Don't install it |
| **Wallpaper Engine folder** in the selector (read) | List your wallpapers and read the one you pick | When you click **Wallpaper Engine folder…** (on Linux the selector reads it through the plugin folder instead) | Yes, but then the selector can't bake |
| **Plugin folder** (read + write) | Copy the wallpaper in and write `dist/index.js` (the old one is kept as `index.js.bak`) | When you click **Plugin folder…** | Yes, but then **Use this** and **＋ Library** can't install |
| **Converted scenes folder** (read) | Find converted scene videos by Workshop ID | When you click **Converted scenes folder…** in the Scene tab | Yes: scenes stay *Not converted yet* |
| **The plugin in Steam** (via Decky) | Reads the Steam Home screen to place the wallpaper and see which game is highlighted. Saves its settings and picks to `settings.json` in Decky's data folder, your library to `chooser.json`, web wallpaper options to `web-options.json` and added folders to `folders.json`. Links Steam's Wallpaper Engine Workshop files into its own folder (`dist/workshop/431960`: hard links, so no extra disk space; refreshed every 5 minutes) so the selector can read them on Linux, and saves the link counts to `workshop-mirror.json` there. It never changes or moves a Workshop file; uninstalling removes only the links | When you install it | Uninstall it in Decky |

The selector keeps a few things in the browser's own storage, on this device only:
- your three folders,
- the name of the wallpaper you last installed,
- display choices (light/dark, background, layout, and whether you closed the desktop-launcher offer).

| Web host | What for | Sends |
|---|---|---|
| fonts.googleapis.com, fonts.gstatic.com | The selector page's font (IBM Plex Sans) | A normal font request (your IP address and browser type, like any web page) |
| github.com | Links in the selector, and the plugin's *new version* button; opened only when you click one | Nothing until you click |
| api.github.com | The plugin asks for the latest version number: at most once a day, and only when you open its panel. Switch it off with **Tell me about new versions** | A normal request (your IP address and browser type); nothing about you or your wallpapers |
| steamloopback.host | Steam's own button pictures for the hints. Despite the name it isn't on the internet: it is how Steam's screen reads its own files on your device | Nothing leaves your device |
| steamcommunity.com | *Open its Workshop page* and *Open the Workshop*; opened only when you choose them | A normal page visit in Steam |
| seatann-dev.github.io | The optional desktop launcher opens the latest selector page here | A normal page request |

Apart from that one version question, the plugin makes **no internet requests**. It talks only to Decky and its own two addresses on your device (`localhost`).

**Web wallpapers are the exception.** A web wallpaper is its author's web page, and it runs inside Steam, fenced off from Decky and your other files. It can load things from its author's own sites, just as it can in Wallpaper Engine. Video wallpapers, including converted scenes, contact nothing.

**The debug log** is written only when you tap **Export debug log**. It goes to Decky's data folder and to your Desktop, and is never sent anywhere. It holds:
- the local time and time zone,
- your plugin settings and per-game picks (Steam app IDs),
- the current wallpaper (its local address, or a web wallpaper's title),
- your library's wallpaper IDs,
- the highlighted game's ID and name,
- Steam page paths,
- where Steam's game art sits on screen,
- the plugin's recent events (mounts, focus changes, timings).

It holds no account details, passwords or file contents.

## How this was made

Decky.wall is my passion project. I'm a veterinarian by profession, and I made this because I want everyone to enjoy their gaming gear to the fullest.

In full transparency: it's coded by Claude Code (Anthropic's AI). The design choices, direction, workflow and testing are mine.

## Credits

- [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader): the plugin loader this runs on.
- [IBM Plex Sans](https://github.com/IBM/plex): the selector's font, SIL Open Font License 1.1, served by Google Fonts.
- [Wallpaper Engine](https://store.steampowered.com/app/431960/Wallpaper_Engine/): wallpapers belong to their Workshop authors. Decky.wall ships none; it only uses the ones in your own Workshop folder.

## Feedback & testing

Found a bug, have an idea, or just want to say it works on your device? **[Open an issue](../../issues/new/choose)**: there are short forms for bugs, ideas and general feedback. Reports from Steam Deck LCD, Legion Go and other handhelds are especially welcome.

---

<p align="center"><a href="./CHANGELOG.md">Changelog</a> · MIT License · Made by <a href="https://github.com/seatann-dev">seatann-dev</a></p>
