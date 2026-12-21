#!/usr/bin/env python3
"""Real-Chrome check of a built selector page (Linux), run before anyone else tests a build.

Runs the flows a returning Linux user hits, in a hidden Chrome with a throwaway profile:
  A. first visit: "Wallpaper Engine folder..." opens the upload window; the gallery matches the folder on disk;
  B. return visit with folders saved by an older version (a plugin folder, and a Wallpaper Engine folder saved
     before Chrome 158, which Chrome now blocks): the old folder is not shown as connected, Reconnect opens the
     upload window, the gallery loads and the Reconnect row hides;
  C. "Use this" on the smallest video: the copied video is byte-identical to the file on disk;
  D. plugin 3.2.7 shares the Wallpaper Engine folder as dist/workshop/431960: on a return visit the wallpapers show
     with no clicks and no upload window (the shared folder here holds each item's project.json).
The plugin folder is a throwaway folder in the page's own browser storage (OPFS): nothing on disk is written.
Unit tests (dev/tests) cover the logic; this covers what only a real browser shows.

Usage: python3 real_chrome_check.py BUILD_DIR [WORKSHOP_431960_DIR]
Needs Chrome (default: flatpak com.google.Chrome; set CHROME to another command) and python3-websockets.
Exit code 0 only if every check passes.
"""
import asyncio, hashlib, http.server, json, os, re, shlex, socket, subprocess, sys, tempfile, threading, time, urllib.request
import websockets

BUILD = os.path.abspath(sys.argv[1])
WPDIR = os.path.abspath(os.path.expanduser(sys.argv[2] if len(sys.argv) > 2 else "~/.local/share/Steam/steamapps/workshop/content/431960"))
CHROME = shlex.split(os.environ.get("CHROME", "flatpak run com.google.Chrome"))
PAGE = "video-wallpaper-selector.html"
results = []


def check(ok, name, detail=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + (" (" + str(detail) + ")" if detail != "" else ""), flush=True)


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


def on_disk():
    """What the page should show: wallpapers per type, and the video files (size, title, path)."""
    counts = {"video": 0, "web": 0, "scene": 0}; videos = []
    for n in sorted(os.listdir(WPDIR)):
        d = os.path.join(WPDIR, n)
        if not os.path.isdir(d): continue
        try: meta = json.load(open(os.path.join(d, "project.json"), encoding="utf-8-sig"))
        except Exception: continue
        if not isinstance(meta, dict): continue
        t = str(meta.get("type", "")).lower()
        if t not in counts: continue
        counts[t] += 1
        f = os.path.join(d, str(meta.get("file") or ""))
        if t == "video" and meta.get("file") and os.path.isfile(f): videos.append((os.path.getsize(f), str(meta.get("title") or n), f))
    return {k: v for k, v in counts.items() if v}, videos


class CDP:
    def __init__(self, ws): self.ws, self.n, self.wait, self.events = ws, 0, {}, []

    async def reader(self):
        async for raw in self.ws:
            m = json.loads(raw)
            if "id" in m and m["id"] in self.wait: self.wait.pop(m["id"]).set_result(m)
            elif m.get("method") == "Page.javascriptDialogOpening":   # the page's confirm()s: answer yes, like a user baking
                self.events.append(m); asyncio.ensure_future(self.call("Page.handleJavaScriptDialog", accept=True))
            elif "method" in m: self.events.append(m)

    async def call(self, method, **params):
        self.n += 1; i = self.n; f = asyncio.get_event_loop().create_future(); self.wait[i] = f
        await self.ws.send(json.dumps({"id": i, "method": method, "params": params}))
        return await asyncio.wait_for(f, 300)

    async def ev(self, js, gesture=False):
        r = await self.call("Runtime.evaluate", expression=js, returnByValue=True, awaitPromise=True, userGesture=gesture)
        res = r.get("result", {})
        if "exceptionDetails" in res: raise RuntimeError(json.dumps(res["exceptionDetails"])[:300])
        return res.get("result", {}).get("value")

    async def chooser(self, secs=8):
        """The upload window the last click opened, or None."""
        for _ in range(secs * 10):
            for e in self.events:
                if e.get("method") == "Page.fileChooserOpened" and not e.get("_used"):
                    e["_used"] = True; return e["params"]
            await asyncio.sleep(0.1)
        return None


STATE = """JSON.stringify({wp:document.getElementById('wpmsg').textContent, plugin:document.getElementById('plugmsg').textContent,
  row:document.getElementById('resumeRow').style.display, text:document.getElementById('gallery').textContent.replace(/\\s+/g,' ').trim().slice(0,80),
  tabs:[...document.querySelectorAll('#gallery button')].map(b=>b.textContent.trim()).filter(t=>/\\(\\d+\\)/.test(t))})"""


async def gallery(cdp, secs=120):
    """Wait for the scan to finish; returns (counts per type, page state)."""
    for _ in range(secs * 2):
        await asyncio.sleep(0.5)
        st = json.loads(await cdp.ev(STATE))
        if st["tabs"] or re.search(r"No wallpapers found|could not read folder", st["text"]): break
    await asyncio.sleep(1); st = json.loads(await cdp.ev(STATE)); got = {}
    for t in st["tabs"]:
        m = re.search(r"(Video|Web|Scene) \((\d+)\)", t)
        if m and int(m.group(2)): got[m.group(1).lower()] = int(m.group(2))
    return got, st


async def load(cdp, reload=False):
    await (cdp.call("Page.reload") if reload else asyncio.sleep(0))
    for _ in range(100):
        await asyncio.sleep(0.2)
        try:
            if await cdp.ev("document.readyState==='complete' && !!document.getElementById('resumeRow')"): break
        except Exception: pass
    await asyncio.sleep(2.5)   # the page restores saved folders right after load
    await cdp.call("Page.setInterceptFileChooserDialog", enabled=True)


async def run(port, want, videos):
    t = [x for x in json.load(urllib.request.urlopen("http://127.0.0.1:%d/json/list" % port)) if PAGE in x.get("url", "")][0]
    async with websockets.connect(t["webSocketDebuggerUrl"], max_size=None) as ws:
        cdp = CDP(ws); reader = asyncio.ensure_future(cdp.reader())
        await cdp.call("Page.enable"); await load(cdp)
        if not await cdp.ev("typeof WP_UPLOAD!=='undefined' && WP_UPLOAD"):
            check(False, "page uses the upload window on Linux (WP_UPLOAD)"); return
        # A. first visit
        cdp.events.clear(); await cdp.ev("document.getElementById('pickwp').click(); 1", True)
        fc = await cdp.chooser(); check(fc, "A first visit: Wallpaper Engine folder... opens the upload window")
        if fc:
            await cdp.call("DOM.setFileInputFiles", files=[WPDIR], backendNodeId=fc["backendNodeId"])
            got, st = await gallery(cdp); check(got == want, "A first visit: the gallery matches the folder on disk", "page %s, disk %s" % (got, want))
        # B. return visit with folders saved by an older version
        print("saved:", await cdp.ev("""(async()=>{ const root=await navigator.storage.getDirectory();
          const p=await root.getDirectoryHandle('Live Wallpaper',{create:true});
          const put=async(d,n,t)=>{const w=await (await d.getFileHandle(n,{create:true})).createWritable(); await w.write(t); await w.close();};
          await put(p,'main.py','x'); await put(p,'plugin.json','{"name":"Live Wallpaper"}');
          await put(await p.getDirectoryHandle('dist',{create:true}),'index.js',TEMPLATE);
          const old=await root.getDirectoryHandle('431960',{create:true});   // stands in for the folder Chrome now blocks
          await idbSet('plugin',p); await idbSet('wp',old); return 'plugin folder + an old Wallpaper Engine folder'; })()"""))
        await load(cdp, reload=True); st = json.loads(await cdp.ev(STATE))
        check(st["wp"] != "431960", "B return visit: the old saved Wallpaper Engine folder is not shown as connected", "pill: " + st["wp"])
        check(st["row"] == "flex" and st["plugin"] == "Live Wallpaper", "B return visit: the Reconnect row shows, plugin folder remembered", "row %s, plugin %s" % (st["row"], st["plugin"]))
        cdp.events.clear(); await cdp.ev("document.getElementById('resume').click(); 1", True)
        fc = await cdp.chooser(); check(fc, "B Reconnect: opens the Wallpaper Engine upload window")
        if not fc:
            got, st = await gallery(cdp, 10); print("     page after Reconnect:", st["wp"], "|", st["text"][:60]); return
        await cdp.call("DOM.setFileInputFiles", files=[WPDIR], backendNodeId=fc["backendNodeId"])
        got, st = await gallery(cdp)
        check(got == want and st["row"] == "none" and st["plugin"] == "Live Wallpaper", "B Reconnect: gallery loads, row hides", "page %s, row %s" % (got, st["row"]))
        # C. Use this on the smallest video with a unique title
        names = [v[1] for v in videos]; pick = next((v for v in sorted(videos) if names.count(v[1]) == 1), None)
        if not pick: check(False, "C Use this: a video with a unique title to bake"); return
        size, title, path = pick
        clicked = await cdp.ev("""(()=>{ const t=[...document.querySelectorAll('#gallery .tile')].find(x=>{const m=x.querySelector('.meta .t'); return m&&m.textContent===%s;});
          if(!t) return 'no tile'; const b=[...t.querySelectorAll('.foot button')].find(b=>/Use this/.test(b.textContent)); if(!b) return 'no button'; b.click(); return 'clicked'; })()""" % json.dumps(title), True)
        for _ in range(20):
            await asyncio.sleep(0.25)
            if await cdp.ev("LW_BUSY"): break
        for _ in range(1200):
            await asyncio.sleep(0.25)
            if not await cdp.ev("LW_BUSY"): break
        await asyncio.sleep(1)
        out = json.loads(await cdp.ev("""(async()=>{ const root=await navigator.storage.getDirectory(); const dist=await (await root.getDirectoryHandle('Live Wallpaper')).getDirectoryHandle('dist');
          const o={wp:{}, result:document.getElementById('result').textContent.slice(0,120)};
          const idx=await (await (await dist.getFileHandle('index.js')).getFile()).text(); o.baked=idx.indexOf('__LW_MEDIA__')<0;
          try{ for await (const [n,h] of (await dist.getDirectoryHandle('wp')).entries()){ if(h.kind!=='file') continue; const f=await h.getFile();
            o.wp[n]=[...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join(''); } }catch(e){ o.err=String(e); }
          return JSON.stringify(o); })()"""))
        h = hashlib.sha256()
        with open(path, "rb") as fh:
            for c in iter(lambda: fh.read(1 << 20), b""): h.update(c)
        check(clicked == "clicked" and h.hexdigest() in out["wp"].values() and out["baked"],
              "C Use this: the copied video is byte-identical and the plugin page is baked",
              "%s, %d bytes; %s" % (title, size, out["result"] if clicked == "clicked" else clicked))
        # D. return visit, the plugin folder shares the Wallpaper Engine folder
        items = {}
        for n in sorted(os.listdir(WPDIR)):
            pj = os.path.join(WPDIR, n, "project.json")
            if os.path.isfile(pj): items[n] = open(pj, encoding="utf-8", errors="replace").read()
        print("shared:", await cdp.ev("""(async()=>{ const items=%s; const root=await navigator.storage.getDirectory();
          const dist=await (await root.getDirectoryHandle('Live Wallpaper')).getDirectoryHandle('dist');
          const m=await (await dist.getDirectoryHandle('workshop',{create:true})).getDirectoryHandle('431960',{create:true});
          for(const [id,txt] of Object.entries(items)){ const w=await (await (await m.getDirectoryHandle(id,{create:true})).getFileHandle('project.json',{create:true})).createWritable(); await w.write(txt); await w.close(); }
          return Object.keys(items).length+' items in dist/workshop/431960'; })()""" % json.dumps(items)))
        cdp.events.clear(); await load(cdp, reload=True)
        got, st = await gallery(cdp)
        opened = any(e.get("method") == "Page.fileChooserOpened" for e in cdp.events)
        check(got == want and not opened and st["wp"] == "431960" and st["row"] != "flex",
              "D shared folder: the wallpapers show on a return visit with no clicks and no upload window",
              "page %s, upload window %s, pill %s, row %s" % (got, opened, st["wp"], st["row"]))
        reader.cancel()


def main():
    if not os.path.isfile(os.path.join(BUILD, PAGE)): sys.exit("no %s in %s" % (PAGE, BUILD))
    if not os.path.isdir(WPDIR): sys.exit("no Wallpaper Engine folder at " + WPDIR)
    want, videos = on_disk(); print("disk:", want, "| build:", BUILD, flush=True)
    web, cdp_port = free_port(), free_port()
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=BUILD, **k)
        def log_message(self, *a): pass
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", web), Quiet)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    profile = tempfile.mkdtemp(prefix="lw-real-chrome-")
    url = "http://127.0.0.1:%d/%s" % (web, PAGE)   # served, not file://, so the page gets browser storage for the throwaway plugin folder
    chrome = subprocess.Popen(CHROME + ["--headless=new", "--window-size=1600,1000", "--user-data-dir=" + profile, "--remote-debugging-port=%d" % cdp_port,
                                        "--remote-debugging-address=127.0.0.1", "--no-first-run", "--disable-sync", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                if any(PAGE in x.get("url", "") for x in json.load(urllib.request.urlopen("http://127.0.0.1:%d/json/list" % cdp_port, timeout=2))): break
            except Exception: pass
            time.sleep(1)
        asyncio.run(run(cdp_port, want, videos))
    except Exception as e:
        check(False, "check ran to the end", repr(e)[:200])
    finally:
        try:
            v = json.load(urllib.request.urlopen("http://127.0.0.1:%d/json/version" % cdp_port, timeout=2))
            async def close():
                async with websockets.connect(v["webSocketDebuggerUrl"]) as ws: await ws.send(json.dumps({"id": 1, "method": "Browser.close"}))
            asyncio.run(close())
        except Exception: pass
        try: chrome.wait(15)
        except Exception: chrome.terminate()
        httpd.shutdown()
    ok = bool(results) and all(results)
    print(("REAL CHROME CHECK PASS" if ok else "REAL CHROME CHECK FAIL") + " (%d/%d)" % (sum(results), len(results)))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
