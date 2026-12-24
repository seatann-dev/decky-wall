# Plugin backend: the wallpaper list, the two read-only file servers, preview stills, web options and settings recovery.
# Usage: python3 serve_test.py [main.py]
import asyncio, http.client, importlib.util, json, os, sys, tempfile, unittest

MAIN = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].endswith(".py") else os.path.join(os.path.dirname(__file__), "..", "src", "plugin", "main.py"))
def load():
    spec = importlib.util.spec_from_file_location("lw_main", MAIN); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

def put(root, rel, data):
    p = os.path.join(root, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "wb") as f: f.write(data if isinstance(data, bytes) else data.encode())
    return p

def gif(frames, loop=True):
    """A 1x1 GIF with this many frames."""
    one = b"\x21\xf9\x04\x00\x0a\x00\x00\x00" + b"\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00" + b"\x02\x02\x44\x01\x00"
    return b"GIF89a\x01\x00\x01\x00\x80\x00\x00\x00\x00\x00\xff\xff\xff" + (b"\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00" if loop else b"") + one * frames + b"\x3b"

class Base(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.mkdtemp(); self.home = os.path.join(self.t, "home"); self.plugin = os.path.join(self.t, "plugin"); self.data = os.path.join(self.t, "data")
        self.lib = os.path.join(self.home, ".local/share/Steam"); self.ws = os.path.join(self.lib, "steamapps/workshop/content/431960")
        W = self.ws
        put(W, "100/project.json", json.dumps({"type": "Video", "file": "clip é.mp4", "title": "Neon <b>Rain</b>", "preview": "preview.gif", "contentrating": "Mature"})); put(W, "100/clip é.mp4", bytes(range(256)) * 40); put(W, "100/preview.gif", gif(5))
        put(W, "200/project.json", json.dumps({"type": "web", "file": "sub/index.html", "title": "Clock", "general": {"localization": {"en-us": {"ui_size": "Clock size"}}, "properties": {
            "schemecolor": {"type": "color", "value": "1 0 0", "text": "ui_browse_properties_scheme_color", "order": 0}, "size": {"type": "slider", "value": 5, "min": 1, "max": 9, "text": "ui_size", "order": 2},
            "night": {"type": "bool", "value": False, "text": "<b>Night</b> mode", "order": 1}, "font": {"type": "combo", "value": "a", "options": [{"label": "Arial", "value": "a"}, {"label": "Bold", "value": "b"}], "text": "Font", "order": 3}, "note": {"type": "text", "value": "", "text": "Read me", "order": 4}}}}))
        put(W, "200/sub/index.html", "<!doctype html><html><HEAD lang=x><title>c</title></HEAD></html>"); put(W, "200/Img/A.PNG", "PNG")
        put(W, "300/project.json", json.dumps({"type": "scene", "file": "scene.json", "title": "Lucy"})); put(W, "300/scene.pkg", "PKG")
        put(W, "400/project.json", json.dumps({"type": "video", "file": "../../../../../../../../secret.mp4", "title": "Evil"})); put(self.t, "secret.mp4", "SECRET")
        put(W, "500/project.json", "{not json"); put(W, "600/project.json", json.dumps({"type": "video", "file": "gone.mp4"}))
        put(W, "700/project.json", json.dumps({"type": "video", "file": "old.wmv", "title": "Old"})); put(W, "700/old.wmv", "WMV")
        put(W, "800/project.json", "\ufeff" + json.dumps({"type": "video", "file": "a.webm"})); put(W, "800/a.webm", "WEBM")
        put(self.plugin, "dist/index.js", "ENGINE"); put(self.plugin, "dist/wp/900/index.html", "<html>baked</html>"); put(self.plugin, "dist/wp/_default_x.mp4", "BAKED")
        os.environ.update(DECKY_USER_HOME=self.home, DECKY_PLUGIN_DIR=self.plugin, DECKY_PLUGIN_RUNTIME_DIR=self.data); self.M = load()
        with open(os.path.join(os.path.dirname(MAIN), "web-shim.js"), "rb") as f: put(self.plugin, "web-shim.js", f.read())
    def items(self): return {i["id"]: i for i in self.M.scan(self.M.we_sources(self.home), self.M.video_folders(self.home))[0].values()}

class Scan(Base):
    def test_types_names_and_order_of_truth(self):
        i = self.items()
        self.assertEqual((i["100"]["type"], i["100"]["file"], i["100"]["name"], i["100"]["prev"]), ("video", "clip é.mp4", "Neon <b>Rain</b>", "preview.gif"))
        self.assertEqual((i["200"]["type"], i["200"]["file"], i["200"]["opts"]), ("web", "sub/index.html", 5)); self.assertEqual((i["300"]["type"], i["300"]["no"]), ("scene", "scene"))
        self.assertEqual((i["800"]["name"], i["100"]["adult"], i["800"]["adult"]), ("800", True, False)); self.assertEqual(i["700"]["no"], "format")
    def test_broken_and_escaping_items_are_left_out(self):
        i = self.items(); self.assertNotIn("400", i); self.assertNotIn("500", i); self.assertNotIn("600", i)
    def test_converted_scene_becomes_playable(self):
        put(self.home, "Videos/Decky.wall scenes/300/project.json", json.dumps({"type": "video", "file": "300-scene.mp4", "title": "Lucy (scene)"})); put(self.home, "Videos/Decky.wall scenes/300/300-scene.mp4", "V")
        i = self.items()["300"]; self.assertEqual((i["type"], i["file"], i["name"], i["scene"]), ("video", "300-scene.mp4", "Lucy", True)); self.assertFalse(i.get("no"))
    def test_a_half_written_conversion_is_ignored(self):
        put(self.home, "Videos/Decky.wall scenes/.300.partial/project.json", json.dumps({"type": "video", "file": "a.mp4"})); put(self.home, "Videos/Decky.wall scenes/.300.partial/a.mp4", "V"); self.assertEqual(self.items()["300"]["type"], "scene")
    def test_own_videos(self):
        put(self.home, "Videos/Decky.wall/Beach day.mp4", "V"); put(self.home, "Videos/Decky.wall/notes.txt", "x")
        own = [x for x in self.items().values() if x["src"] == "folder"]; self.assertEqual([(x["name"], x["type"]) for x in own], [("Beach day", "video")]); self.assertRegex(own[0]["id"], r"^own-[0-9a-f]{16}$")
    def test_second_library_and_first_wins(self):
        sd = os.path.join(self.t, "sd"); put(self.lib, "steamapps/libraryfolders.vdf", '"libraryfolders"\n{\n"1"\n{\n"path"  "%s"\n}\n}' % sd)
        put(sd, "steamapps/workshop/content/431960/100/project.json", json.dumps({"type": "video", "file": "b.mp4", "title": "Copy"})); put(sd, "steamapps/workshop/content/431960/100/b.mp4", "V")
        put(sd, "steamapps/workshop/content/431960/101/project.json", json.dumps({"type": "video", "file": "b.mp4", "title": "On SD"})); put(sd, "steamapps/workshop/content/431960/101/b.mp4", "V")
        i = self.items(); self.assertEqual((i["100"]["file"], i["101"]["name"]), ("clip é.mp4", "On SD"))
    def test_folders_can_be_added_and_removed(self):
        x = os.path.join(self.t, "mine"); put(x, "a.mp4", "V"); r = self.M.folder_change(x, True); self.assertTrue(r["ok"]); self.assertIn(os.path.realpath(x), self.M.video_folders(self.home)); self.assertTrue(any(v["name"] == "a" for v in self.items().values()))
        self.assertFalse(self.M.folder_change(os.path.join(self.t, "nope"), True)["ok"]); self.assertFalse(self.M.folder_change("relative", True)["ok"])
        self.M.folder_change(x, False); self.assertNotIn(os.path.realpath(x), self.M.video_folders(self.home)); self.assertTrue(os.path.exists(os.path.join(x, "a.mp4")))

class Still(unittest.TestCase):
    def test_first_frame_only(self):
        M = load(); s = M.gif_still(gif(5)); self.assertEqual(s, gif(1, False)); self.assertEqual(M.gif_still(gif(1)), gif(1, False))
    def test_a_fade_in_from_black_uses_a_later_frame(self):
        M = load(); H = b"GIF89a\x02\x00\x02\x00\x00\x00\x00"
        def fr(n, clear=0, w=2): return b"\x21\xf9\x04" + bytes([clear]) + b"\x0a\x00\x00\x00" + b"\x2c\x00\x00\x00\x00" + bytes([w, 0, 2, 0, 0]) + b"\x02" + bytes([n]) + bytes([n]) * n + b"\x00"
        self.assertEqual(M.gif_still(H + fr(3) + fr(200, w=1) + fr(180, 1) + fr(150) + b"\x3b"), H + fr(150) + b"\x3b"); self.assertEqual(M.gif_still(H + fr(3) + fr(180, 1) + b"\x3b"), H + fr(180, 1) + b"\x3b"); self.assertEqual(M.gif_still(H + fr(100) + fr(200) + b"\x3b"), H + fr(100) + b"\x3b")
    def test_junk_is_returned_unchanged(self):
        M = load()
        for b in (b"", b"GIF89a", b"\xff\xd8jpeg", gif(3)[:30]): self.assertEqual(M.gif_still(b), b)

class Serve(Base):
    def run_with(self, fn):
        async def go():
            srv = await self.M.servers_start()
            try: return await asyncio.get_running_loop().run_in_executor(None, fn, srv["media"], srv["web"])
            finally: await self.M.servers_stop()
        self.M.scan_now(); return asyncio.run(go())
    def get(self, port, path, method="GET", host=None, key=True, **h):
        c = http.client.HTTPConnection("127.0.0.1", port, timeout=5); c.request(method, "/plugins/" + self.M.KEY + path if key else path, headers={"Host": host or "localhost:%d" % port, **{k.replace("_", "-"): v for k, v in h.items()}})
        r = c.getresponse(); b = r.read(); c.close(); return r.status, dict((k.lower(), v) for k, v in r.getheaders()), b
    VID = "/i/100/clip%20%C3%A9.mp4"
    def test_video_whole_and_ranges(self):
        full = bytes(range(256)) * 40
        def f(m, w):
            s, h, b = self.get(m, self.VID + "?v=1"); self.assertEqual((s, h["content-type"], b, h["accept-ranges"]), (200, "video/mp4", full, "bytes")); self.assertNotIn("access-control-allow-origin", h)
            for r, a, e in (("bytes=0-99", 0, 100), ("bytes=10000-", 10000, 10240), ("bytes=-5", 10235, 10240), ("bytes=5-999999", 5, 10240)):
                s, h, b = self.get(m, self.VID, Range=r); self.assertEqual((s, b, h["content-range"]), (206, full[a:e], "bytes %d-%d/10240" % (a, e - 1)))
            s, h, b = self.get(m, self.VID, Range="bytes=20000-"); self.assertEqual((s, h["content-range"]), (416, "bytes */10240"))
            s, h, b = self.get(m, self.VID, method="HEAD"); self.assertEqual((s, h["content-length"], b), (200, "10240", b""))
            s, h, b = self.get(m, self.VID); self.assertEqual(self.get(m, self.VID, If_None_Match=h["etag"])[0], 304)
        self.run_with(f)
    def test_keep_alive(self):
        def f(m, w):
            c = http.client.HTTPConnection("127.0.0.1", m, timeout=5)
            for _ in range(3): c.request("GET", "/plugins/" + self.M.KEY + self.VID, headers={"Range": "bytes=0-9"}); r = c.getresponse(); self.assertEqual((r.status, len(r.read())), (206, 10))
            c.close()
        self.run_with(f)
    def test_preview_is_a_still(self):
        def f(m, w): s, h, b = self.get(m, "/t/100"); self.assertEqual((s, h["content-type"], b), (200, "image/gif", gif(1, False))); self.assertEqual(self.get(m, "/t/200")[0], 404)
        self.run_with(f)
    def test_media_port_serves_only_the_video_itself(self):
        def f(m, w):
            for p in ("/i/100/project.json", "/i/200/sub/index.html", "/i/300/scene.pkg", "/wp/900/index.html", "/", "/i/100/", "/i/999/a", "/i/100/..%2f200/Img/A.PNG", "/i/100/%00"): self.assertEqual(self.get(m, p)[0], 404, p)
        self.run_with(f)
    def test_web_port_cannot_read_videos_or_escape(self):
        os.symlink(os.path.join(self.t, "secret.mp4"), os.path.join(self.ws, "200", "link.mp4"))
        def f(m, w):
            for p in (self.VID, "/t/100", "/i/200/../100/project.json", "/i/200/..%2f100%2fproject.json", "/i/200/link.mp4", "/i/200/%2e%2e/%2e%2e/x", "/wp/_default_x.mp4", "/wp/900/../../index.js", "/i/200/Img"): self.assertEqual(self.get(w, p)[0], 404, p)
        self.run_with(f)
    def test_web_page_gets_the_helper_once_with_its_settings(self):
        def f(m, w):
            s, h, b = self.get(w, "/i/200/sub/index.html?v=1"); t = b.decode(); self.assertEqual((s, h["content-type"]), (200, "text/html; charset=utf-8")); self.assertEqual(h["content-length"], str(len(b)))
            self.assertTrue(t.startswith("<!doctype html><html><HEAD lang=x><script>")); self.assertIn('"size": {"value": 5', t); self.assertNotIn("__SNAPSHOT__;", t.replace("three placeholder", "")); self.assertNotIn("=__CFG__", t); self.assertTrue(t.endswith("</script><title>c</title></HEAD></html>"))
            self.assertEqual(self.get(w, "/i/200/Img/A.PNG")[2], b"PNG"); self.assertEqual(self.get(w, "/i/200/img/a.png")[2], b"PNG", "Windows wallpapers mix upper and lower case")
            self.assertEqual(self.get(w, "/wp/900/index.html")[2], b"<html>baked</html>")
        self.run_with(f)
    def test_nothing_answers_without_the_key(self):
        def f(m, w):
            for port, p in ((m, self.VID), (m, "/t/100"), (w, "/i/200/sub/index.html"), (w, "/wp/900/index.html"), (m, "/plugins/0" + self.M.KEY + self.VID), (m, "/plugins/" + self.VID), (m, "/" + self.M.KEY + self.VID)): self.assertEqual(self.get(port, p, key=False)[0], 404, p)
        self.assertNotEqual(self.M.KEY, load().KEY); self.assertRegex(self.M.KEY, "^[0-9a-f]{18}$"); self.run_with(f)
    def test_other_hosts_methods_and_junk_are_refused(self):
        def f(m, w):
            self.assertEqual(self.get(m, self.VID, host="evil.example")[0], 403); self.assertEqual(self.get(m, self.VID, host="evil.example:%d" % m)[0], 403); self.assertEqual(self.get(m, self.VID, method="POST")[0], 405)
            import socket
            for raw in (b"\r\n\r\n", b"GET\r\n\r\n", b"GET / HTTP/1.1\r\n" + b"A: " + b"x" * 40000 + b"\r\n\r\n"):
                k = socket.create_connection(("127.0.0.1", m), 5); k.sendall(raw)
                try: k.recv(200)
                except OSError: pass
                k.close()
            self.assertEqual(self.get(m, self.VID)[0], 200)
        self.run_with(f)
    def test_listens_on_this_device_only_and_survives_a_taken_port(self):
        import socket
        k = socket.socket(); k.bind(("127.0.0.1", 0)); k.listen(1); self.M.PORTS = {"media": k.getsockname()[1], "web": k.getsockname()[1]}
        async def go():
            s = await self.M.servers_start(); names = [x.getsockname()[0] for v in self.M._servers.values() for x in v.sockets]; await self.M.servers_stop(); return s, names
        s, names = asyncio.run(go()); self.assertEqual(set(names), {"127.0.0.1"}); self.assertNotEqual(s["media"], s["web"]); self.assertNotIn(k.getsockname()[1], s.values()); k.close()

    def test_two_starts_at_once_make_one_pair(self):
        async def go():
            a, b = await asyncio.gather(self.M.servers_start(), self.M.servers_start()); n = len(self.M._servers); await self.M.servers_stop(); return a, b, n
        a, b, n = asyncio.run(go()); self.assertEqual((a, n), (b, 2))

class Options(Base):
    def test_list_is_readable_and_ordered(self):
        self.M.scan_now(); o = self.M.web_options("200"); self.assertEqual([(x["key"], x["text"], x["type"]) for x in o["options"]], [("schemecolor", "Scheme color", "color"), ("night", "Night mode", "bool"), ("size", "Clock size", "slider"), ("font", "Font", "combo")])
        self.assertEqual(o["options"][3]["options"], [{"label": "Arial", "value": "a"}, {"label": "Bold", "value": "b"}]); self.assertEqual(self.M.web_options("100"), {"options": []})
    def test_saved_options_reach_the_page_and_can_be_reset(self):
        self.M.scan_now(); v0 = self.M.listing()["items"]; v0 = [i for i in v0 if i["id"] == "200"][0]["ov"]
        self.assertTrue(self.M.web_options_save("200", {"size": 8, "bogus": 1})); self.assertIn('"size": {"value": 8', self.M.web_page("200").decode()); self.assertNotIn("bogus", self.M.web_page("200").decode())
        v1 = [i for i in self.M.listing()["items"] if i["id"] == "200"][0]["ov"]; self.assertNotEqual(v0, v1); self.assertEqual([x for x in self.M.web_options("200")["options"] if x["key"] == "size"][0]["value"], 8)
        self.M.web_options_save("200", None); self.assertIn('"size": {"value": 5', self.M.web_page("200").decode())
    def test_a_script_tag_in_a_setting_cannot_break_out(self):
        self.M.scan_now(); self.M.web_options_save("200", {"font": "</script><script>alert(1)</script>"}); self.assertNotIn("</script><script>alert", self.M.web_page("200").decode())

class Chooser(Base):
    def P(self): return self.M.Plugin
    def test_library_is_kept_in_its_own_file(self):
        P = self.P()
        async def go():
            self.assertTrue(await P.settings_save(P, '{"def": "1"}')); self.assertTrue(await P.chooser_save(P, json.dumps({"lib": [{"id": "100", "name": "é"}]})))
            for bad in ("[]", "{nope", None, 5, "x" * (1024 * 1024 + 1)): self.assertFalse(await P.chooser_save(P, bad))
            r = await P.wallpapers(P); await self.M.servers_stop(); return r, await P.settings_load(P)
        r, s = asyncio.run(go()); self.assertEqual(r["saved"], {"lib": [{"id": "100", "name": "é"}]}); self.assertEqual(json.loads(s), {"def": "1"})
        put(self.data, "chooser.json", "garbage"); self.assertEqual(self.M.chooser_read(), {})
    def test_new_subscription_is_linked_at_once_and_marked_near(self):
        self.M.scan_now(); L = {i["id"]: i for i in self.M.listing()["items"]}; self.assertTrue(L["100"]["near"]); self.assertTrue(os.path.samefile(os.path.join(self.plugin, "dist/workshop/431960/100/clip é.mp4"), os.path.join(self.ws, "100/clip é.mp4"))); self.assertFalse(L["200"]["near"]); self.assertFalse(L["300"]["near"])
        put(self.ws, "101/project.json", json.dumps({"type": "video", "file": "n.mp4"})); put(self.ws, "101/n.mp4", "NEW"); self.M.scan_now(); self.assertTrue([i for i in self.M.listing()["items"] if i["id"] == "101"][0]["near"])
    def test_a_replaced_file_is_not_near_until_linked_again(self):
        self.M.scan_now(); p = os.path.join(self.ws, "100/clip é.mp4"); os.unlink(p); put(self.ws, "100/clip é.mp4", "UPDATED"); self.M._items, _ = self.M.scan([self.ws], []); self.assertFalse([i for i in self.M.listing()["items"] if i["id"] == "100"][0]["near"]); self.M.scan_now(); self.assertTrue([i for i in self.M.listing()["items"] if i["id"] == "100"][0]["near"])
    def test_backend_method_returns_everything_the_picker_needs(self):
        P = self.P()
        async def go():
            await P._main(P); r = await P.wallpapers(P); await P._unload(P); return r
        r = asyncio.run(go()); self.assertTrue(r["ok"]); self.assertTrue(r["media"] and r["web"]); self.assertEqual({i["id"] for i in r["items"]}, {"100", "200", "300", "700", "800"}); self.assertFalse(any("root" in i for i in r["items"]), "no paths leave the backend")

if __name__ == "__main__":
    s = unittest.defaultTestLoader.loadTestsFromModule(sys.modules["__main__"]); r = unittest.TextTestRunner(verbosity=0).run(s); bad = len(r.failures) + len(r.errors)
    print(("FAILED " if bad else "ALL PASS ") + "%d passed, %d failed [%s]" % (r.testsRun - bad, bad, MAIN)); sys.exit(1 if bad else 0)
