# Plugin backend: the Wallpaper Engine folder shared through the plugin folder (Linux).
# Chrome 158+ refuses folders under ~/.local/share, where Steam keeps Workshop items, and an upload can't be
# remembered. So the backend keeps dist/workshop/431960 as hard links of every Workshop file (no extra disk space);
# the selector reads it through the plugin folder it already remembers. Usage: python3 mirror_test.py [main.py]
import asyncio, errno, importlib.util, json, os, shutil, sys, tempfile, unittest

MAIN = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].endswith(".py") else os.path.join(os.path.dirname(__file__), "..", "src", "plugin", "main.py"))
spec = importlib.util.spec_from_file_location("lw_main", MAIN); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)


def put(root, rel, data):
    p = os.path.join(root, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w") as f: f.write(data)
    return p


def files(root):
    out = {}
    for d, _, fs in os.walk(root):
        for f in fs: p = os.path.join(d, f); out[os.path.relpath(p, root)] = p
    return out


class Mirror(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.mkdtemp(); self.src = os.path.join(self.t, "steam", "steamapps", "workshop", "content", "431960")
        self.plugin = os.path.join(self.t, "plugin"); self.dest = os.path.join(self.plugin, "dist", "workshop", "431960")
        put(self.src, "100/project.json", json.dumps({"type": "video", "file": "clip.mp4", "title": "Neon Rain"})); put(self.src, "100/clip.mp4", "VIDEO")
        put(self.src, "200/project.json", json.dumps({"type": "web", "file": "index.html"})); put(self.src, "200/index.html", "<html>"); put(self.src, "200/img/deep/a.png", "PNG")
        put(self.plugin, "dist/index.js", "ENGINE"); put(self.plugin, "dist/wp/_default_x.mp4", "BAKED")

    def tearDown(self): shutil.rmtree(self.t)

    def test_links_every_file(self):
        r = M.mirror_sync([self.src], self.dest)
        got = files(self.dest)
        self.assertEqual(sorted(got), sorted(files(self.src)))
        for rel, p in got.items(): self.assertTrue(os.path.samefile(p, os.path.join(self.src, rel)), rel + " is a hard link, not a copy")
        self.assertEqual(r["linked"], 5)

    def test_second_run_changes_nothing(self):
        M.mirror_sync([self.src], self.dest); r = M.mirror_sync([self.src], self.dest)
        self.assertEqual((r["linked"], r["removed"], r["kept"]), (0, 0, 5))

    def test_follows_a_steam_update(self):   # Steam replaces a file: new inode, the old link must go
        M.mirror_sync([self.src], self.dest)
        tmp = put(self.src, "100/clip.new", "VIDEO-v2"); os.replace(tmp, os.path.join(self.src, "100/clip.mp4"))
        r = M.mirror_sync([self.src], self.dest); p = os.path.join(self.dest, "100/clip.mp4")
        self.assertTrue(os.path.samefile(p, os.path.join(self.src, "100/clip.mp4"))); self.assertEqual(open(p).read(), "VIDEO-v2"); self.assertEqual(r["linked"], 1)

    def test_new_and_unsubscribed_items(self):
        M.mirror_sync([self.src], self.dest)
        put(self.src, "300/project.json", "{}"); shutil.rmtree(os.path.join(self.src, "200"))
        M.mirror_sync([self.src], self.dest)
        self.assertTrue(os.path.isfile(os.path.join(self.dest, "300/project.json")))
        self.assertFalse(os.path.exists(os.path.join(self.dest, "200")), "an unsubscribed item leaves the mirror")

    def test_skips_symlinks(self):
        outside = put(self.t, "secret.txt", "SECRET")
        os.symlink(outside, os.path.join(self.src, "100", "link.txt")); os.symlink(os.path.join(self.src, "200"), os.path.join(self.src, "999"))
        M.mirror_sync([self.src], self.dest)
        self.assertFalse(os.path.lexists(os.path.join(self.dest, "100/link.txt"))); self.assertFalse(os.path.lexists(os.path.join(self.dest, "999")))

    def test_touches_nothing_outside_the_mirror(self):
        put(self.plugin, "dist/workshop/notes.txt", "keep")
        M.mirror_sync([self.src], self.dest)
        self.assertEqual(open(os.path.join(self.plugin, "dist/index.js")).read(), "ENGINE")
        self.assertEqual(open(os.path.join(self.plugin, "dist/wp/_default_x.mp4")).read(), "BAKED")
        self.assertEqual(open(os.path.join(self.plugin, "dist/workshop/notes.txt")).read(), "keep")
        self.assertEqual(sorted(files(self.src)), sorted(files(self.dest)), "the Workshop folder itself is unchanged")
        with self.assertRaises(ValueError): M.mirror_sync([self.src], os.path.join(self.plugin, "dist"))

    def test_other_disk_is_reported_not_raised(self):   # e.g. a Steam library on an SD card: hard links are impossible
        real = os.link
        def nolink(*a, **k): raise OSError(errno.EXDEV, "Invalid cross-device link")
        os.link = nolink
        try: r = M.mirror_sync([self.src], self.dest)
        finally: os.link = real
        self.assertEqual(r["linked"], 0); self.assertTrue(r["errors"] >= 1)

    def test_finds_every_steam_library(self):
        home = os.path.join(self.t, "home"); lib2 = os.path.join(self.t, "games")
        put(home, ".local/share/Steam/steamapps/workshop/content/431960/1/project.json", "{}")
        put(lib2, "steamapps/workshop/content/431960/2/project.json", "{}")
        put(home, ".local/share/Steam/steamapps/libraryfolders.vdf", '"libraryfolders"\n{\n "0"\n {\n  "path"\t\t"%s"\n }\n "1"\n {\n  "path"\t\t"%s"\n }\n}\n' % (os.path.join(home, ".local/share/Steam"), lib2))
        got = M.we_sources(home)
        self.assertEqual(got, [os.path.realpath(os.path.join(home, ".local/share/Steam/steamapps/workshop/content/431960")), os.path.realpath(os.path.join(lib2, "steamapps/workshop/content/431960"))])

    def test_backend_keeps_it_in_the_plugin_folder(self):   # what Decky runs: env -> dist/workshop/431960, status written
        home = os.path.join(self.t, "home"); rt = os.path.join(self.t, "runtime")
        put(home, ".local/share/Steam/steamapps/workshop/content/431960/7/project.json", "{}")
        env = {"DECKY_USER_HOME": home, "DECKY_PLUGIN_DIR": self.plugin, "DECKY_PLUGIN_RUNTIME_DIR": rt}
        old = {k: os.environ.get(k) for k in env}; os.environ.update(env)
        try:
            r = M.mirror_once()
            self.assertTrue(os.path.samefile(os.path.join(self.dest, "7/project.json"), os.path.join(home, ".local/share/Steam/steamapps/workshop/content/431960/7/project.json")))
            self.assertEqual(json.load(open(os.path.join(rt, "workshop-mirror.json")))["linked"], 1); self.assertEqual(r["linked"], 1)
        finally:
            for k, v in old.items():
                if v is None: os.environ.pop(k, None)
                else: os.environ[k] = v

    def test_main_starts_and_stops_the_loop(self):
        calls = []; real = M.mirror_once; M.mirror_once = lambda: calls.append(1) or {"linked": 0}
        async def go():
            await M.Plugin._main(M.Plugin); await asyncio.sleep(0.2); await M.Plugin._unload(M.Plugin)
        try: asyncio.run(go())
        finally: M.mirror_once = real
        self.assertEqual(len(calls), 1, "one sync at start (the next one waits 5 minutes)")

    def test_settings_still_work(self):
        rt = os.path.join(self.t, "rt2"); os.environ["DECKY_PLUGIN_RUNTIME_DIR"] = rt
        try:
            self.assertTrue(asyncio.run(M.Plugin.settings_save(M.Plugin, '{"a":1}'))); self.assertEqual(asyncio.run(M.Plugin.settings_load(M.Plugin)), '{"a":1}')
        finally: os.environ.pop("DECKY_PLUGIN_RUNTIME_DIR", None)


if __name__ == "__main__":
    r = unittest.main(argv=[sys.argv[0]], exit=False, verbosity=0).result
    n = r.testsRun; bad = len(r.failures) + len(r.errors)
    print(("ALL PASS %d passed, 0 failed" % n) if not bad else ("FAILED %d failed, %d passed" % (bad, n - bad)), "[" + MAIN + "]")
