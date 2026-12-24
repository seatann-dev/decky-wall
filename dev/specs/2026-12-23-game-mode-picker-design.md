# Pick wallpapers in Game Mode (v3.3.0): design

Date: 2026-12-23. Asked for by Sea: "a full function (audit, grilled 1, revised 2 times) pick wallpaper in game mode",
then "Grill yourself then revised it". Branch `v3.3.0-game-mode-picker` from main 32f043a. Not pushed; pushing needs Sea's OK.

## Goal

Subscribe to a wallpaper in Steam, press a button in Quick Access, choose it with the controller, and it plays. No
Chrome, no Desktop Mode, no folder to connect, nothing copied. Updating the plugin no longer loses anything.

Full function means: video, web and converted-scene wallpapers; every Steam library including SD cards; your own video
files; the main wallpaper and per-game picks; live preview; search, type tabs, sorting, favourites; web wallpaper options.

**Non-goals:** playing scenes live; editing the Workshop; battery measuring (Sea: no); audio.
**Anti-goals:** changing or copying a Workshop file; a web wallpaper reaching Decky; a silent black screen; losing picks,
favourites or settings; anything listening beyond this device; slower Home scrolling than v3.2.7.

## Facts (tested on the Ally, 2026-12-23, Steam's Chrome 126)

- A second localhost port works in Steam's UI for video and iframes. A page there is **fenced off** from Decky,
  keeps `localStorage`, and can fetch its own files.
- All 49 Workshop videos open in Steam (median 104 ms). 89 items: 49 video, 31 scene, 9 web. Previews: 77 GIF, 12 JPG,
  median 832 KB, 63 MB in total.
- The backend runs as the user, not root. `@decky/ui` components needed are all present.

## Approaches

1. **The backend serves wallpapers itself, read-only, on 127.0.0.1** (chosen). One mechanism for every source, isolates
   web wallpapers, no copies, so an update can't wipe anything.
2. Play from Decky's `/dist/` through the hard links. No server, but SD cards fail, web wallpapers stay on Decky's
   address, and every web wallpaper needs generated files.
3. Let the picker bake like the selector. Copies gigabytes and is wiped by every update.

## Design (revision 1, after the grilling below)

**Backend (`main.py`)**
- `scan()` builds the list: Workshop folders of every library, then folders of the user's own videos
  (`~/Videos/Decky.wall`, `~/Videos/Decky.wall scenes`, plus folders added in the picker). A converted scene
  (folder named by its Workshop ID, `project.json` type video) turns that scene into a playable item.
- Two listeners on 127.0.0.1: **media** (videos, preview stills) and **web** (web wallpapers only). GET and HEAD, Host
  header checked, byte ranges, paths resolved and refused outside the item's own folder. asyncio only, no new imports.
- Web pages get the same helper script the selector injects (one source file now, `web-shim.js`), added while serving.
- Preview stills: a GIF is cut after its first frame, so a grid doesn't animate 77 GIFs.
- `settings.json` keeps a last-good copy; a damaged file is set aside, never deleted, and the copy is used.

**Engine**
- A pick is an ID. It resolves to the baked library entry if there is one, else to the backend's list.
- Web wallpapers baked earlier (`dist/wp`) are also played from the web port. Without the new backend they get a strict
  sandbox instead.
- A video that fails is retried, then Steam's art comes back and Quick Access says why.
- "Use this" on the desktop wins over an older pick made in Quick Access.

**Screens**
- Quick Access: status line, **Choose wallpaper**, quick picks (favourites, then recent), then the existing controls.
- Full page `/live-wallpaper`: who it's for (Main / the game you were on), tabs (All, Video, Web, Scenes, Favourites),
  search, sort, grid. The focused video plays behind the grid. A = use, X = favourite, Y = options menu.

## Grilling (by myself) and what it changed

| Hard question | Answer, and the change |
|---|---|
| Can a hostile web wallpaper still do harm on the new address? | It could read files served there. So media and web get **separate ports**: your own videos aren't readable from web pages. The iframe also gets `sandbox="allow-scripts allow-same-origin"` (no pop-ups, no leaving the page). |
| Can a website in a browser read my wallpapers through the port? | No cross-origin header is sent, and requests with another Host are refused (DNS rebinding). |
| `project.json` says `file: ../../secret`? | Every path is resolved with links followed and must stay inside the item's folder. |
| Port taken, or the backend restarts with a new port? | Port 0 fallback; the engine asks for the list again before retrying a failed video. |
| At boot the pick isn't resolvable yet: does the wrong wallpaper flash? | Until the list arrives (8 s at most) the game art stays, instead of the baked wallpaper. |
| You unsubscribe from a wallpaper in use? | Falls back to main, then to art, and the panel names what's gone. The pick is kept in case it returns. |
| Only the selector is updated, not the plugin zip? | The picker says to install the zip; everything old keeps working. |
| Does the preview slow the page or a running game? | One preview at a time, after 0.5 s on a card, never while a game runs, dropped when the page closes. Web previews only on request. |
| 500 subscriptions? | 60 cards at a time, images load when near the screen. |
| The injector could mistake the picker's preview for Home art? | The picker's root is excluded from the art search, and Home's wallpaper is parked while the page is open. |
| Is a first-frame still ever black? | Sometimes. The live preview covers it. |
| Will an update ever wipe the old library? | Once more, on the move to v3.3.0, but picks are Workshop IDs and resolve from the Workshop. Wallpapers customised in the selector need customising again. |
| Two wallpapers' options clash? | Options are stored per ID and are part of the page address, so a change reloads it. |

## Also in this release

Bugs from the audit: a Quick Access default beating "Use this"; library-only first run; silent black screen; damaged
settings never saving; SD-card items re-tried every 5 minutes. Then, if time is left: shuffle and the update notice.

## Testing

New suites: `serve_test.py` (scan, server, stills, settings) and `v330.test.js` (resolving, picking, failures, picker
page). All old suites must stay green. On the Ally: the real page in Big Picture with a separate copy of the settings.

## Revision 2 (after building it and grilling the build)

| Hard question | Answer, and the change |
|---|---|
| Can a web site in a desktop browser learn which wallpapers are here by trying addresses? | Yes, by whether a picture loads. Every address now holds a random key that changes at each start. |
| Is ten seconds of retrying enough? | No: a drive can need a minute after sleep. It retries for about four minutes, and starts over after waking. |
| Is "Steam can't read this format" true? | Not when the file is missing: Steam reports both the same way. The message says both. |
| Does "each time it wakes" work? | The planned signal (`RegisterForOnResumeFromSuspend`) no longer exists in Steam. A gap of over 2.5 minutes in the plugin's own tick is used instead. |
| Does the new page appear after an update without restarting Steam? | Decky keeps a page's first component while the number of pages stays the same, so the old one would show. The page now always hands over to the newest version. |
| Are the preview stills useful? | 7 of 77 were black (they fade in). A later full frame is used when the first is nearly empty. |
| What if someone else holds the device? | **Blur mature previews** (Workshop's own rating). |

Checked in Steam's Big Picture on the Ally: every button, both windows, search, per-game picks, shuffle, a backend that
dies and returns on another port, a web wallpaper kept away from Decky and the video port, 120 fps on
Home and while scrolling the page. Not checked there: an SD card, a real sleep, the installed zip.

## Revision 3 (Sea, 2026-12-24, after trying it on the Ally)

Sea: "i should be able to pick and remove the all theme i have in library / when i open a plugin i saw the all wallpaper library i have /
the next 3 tab is the vids webs and scence"; "there is no selected cursor when i use a controller"; "you didn't touch the main wall
paper code from last version right ?? just add this choosing to the plugin".

- **The engine is v3.2.7's again, line for line** (`tests/frozen_test.py`). The chooser (`patches/v330_chooser.js`) is one block that fills
  the engine's library and calls its existing methods. Two methods are wrapped from outside: where a library file lives, and the fence
  around web wallpapers. **Taken out again** because they changed the engine or its settings code: Steam's art coming back when a video
  fails, retries, the damaged-settings repair, skipping SD-card items in the mirror.
- **Library** replaces All and Favourites: it is what the panel opens with and the page's first tab. Using a wallpaper adds it. Its own file, `chooser.json`.
- Workshop videos on the same drive play from Decky's address, as library videos always did, so they don't depend on the new servers.
- **Themes** (Sea: "im not sastify with UI color", "pick a theme ??"): four sets of colours, switched on the page or in Quick Access, saved. Black is the start:
  the first blue-grey clashed with Sea's Obsidian Steam.
- **Button hints** (Sea: "we forget buttons hint", "make it next to owns video"): right after **Own videos** and above the library in Quick Access, drawn with
  Steam's own glyphs for the controller in use. Steam's footer already had them, but the Art Hero theme's "no footer" option hides it. The tabs, tools and hints stay in place; only the wallpapers scroll.
- **Cursor:** Steam's `div:focus { outline: none }` beat the outline. It is `!important` now, takes the Focus Highlight Color theme's colour, and moves to the neighbour after a removal.
