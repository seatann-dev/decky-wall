# The Scene Converter's parts that need no Wallpaper Engine: packages, video layers, finding Steam's things, output folders.
import importlib.util, io, json, os, shutil, struct, subprocess, sys, tempfile, unittest
HERE = os.path.dirname(os.path.abspath(__file__)); C = os.path.join(HERE, "..", "..", "converter"); sys.path.insert(0, C); sys.dont_write_bytecode = True
import we_tex as T
import scene_converter as S

def unlz4(b, n):
    """A plain LZ4 block decoder, to prove the stored blocks are valid."""
    i, o = 0, bytearray()
    while i < len(b):
        t = b[i]; i += 1; l = t >> 4
        if l == 15:
            while True:
                x = b[i]; i += 1; l += x
                if x != 255: break
        o += b[i:i + l]; i += l
        if i >= len(b): break
        d = b[i] | b[i + 1] << 8; i += 2; m = (t & 15) + 4
        if t & 15 == 15:
            while True:
                x = b[i]; i += 1; m += x
                if x != 255: break
        for _ in range(m): o.append(o[-d])
    assert len(o) == n, (len(o), n); return bytes(o)

def pkg(files):
    h = struct.pack("<I", 8) + b"PKGV0019" + struct.pack("<I", len(files)); at = 0
    for n, b in files.items(): e = n.encode(); h += struct.pack("<I", len(e)) + e + struct.pack("<II", at, len(b)); at += len(b)
    return h + b"".join(files.values())

def unpkg(path):
    m, e = T.read_pkg(path)
    with open(path, "rb") as f:
        out = {}
        for n, o, s in e: f.seek(o); out[n] = f.read(s)
    return m, out

class Tex(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.t = tempfile.mkdtemp(); v = os.path.join(cls.t, "v.mp4")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=30:duration=3", "-pix_fmt", "yuv420p", v], check=True)
        with open(v, "rb") as f: mp4 = f.read()
        tex = b"TEXV0005\0TEXI0001\0" + struct.pack("<7I", 0, 34, 1280, 720, 1280, 720, 0xABCD) + b"TEXB0004\0" + struct.pack("<IIIIIIII", 1, 35, 1, 1, 0, 1280, 720, 0) + struct.pack("<I", len(mp4)) + mp4
        cls.src = os.path.join(cls.t, "src"); os.makedirs(cls.src); cls.files = {"scene.json": b"{}", "materials/bg.tex": tex, "materials/bg.json": json.dumps({"passes": [{"textures": ["bg", None], "shader": "x"}]}).encode(), "materials/other.json": b'{"passes":[{"textures":["zz"]}]}', "materials/still.tex": b"TEXV0005\0" + b"x" * 300, "shaders/a \xc3\xa9.frag".encode().decode("latin-1"): b"void"}
        with open(os.path.join(cls.src, "scene.pkg"), "wb") as f: f.write(pkg(cls.files))
        with open(os.path.join(cls.src, "project.json"), "w") as f: f.write("{}")
        cls.dst = os.path.join(cls.t, "dst"); cls.done = T.convert(cls.src, cls.dst); cls.m, cls.out = unpkg(os.path.join(cls.dst, "scene.pkg"))
    def test_only_the_video_layer_changes(self):
        self.assertEqual(T.video_layers(os.path.join(self.src, "scene.pkg")), ["materials/bg.tex"]); self.assertEqual((self.done, self.m, list(self.out)), (["materials/bg.tex"], b"PKGV0019", list(self.files)))
        for n in ("scene.json", "materials/other.json", "materials/still.tex"): self.assertEqual(self.out[n], self.files[n])
        self.assertEqual(json.loads(self.out["materials/bg.json"]), {"passes": [{"textures": ["bg", None], "shader": "x", "combos": {"SPRITESHEET": 1}}]}); self.assertEqual(sorted(os.listdir(self.dst)), ["project.json", "scene.pkg"])
    def test_sheet_header_frames_and_pictures(self):
        b = self.out["materials/bg.tex"]; self.assertTrue(b.startswith(b"TEXV0005\0TEXI0001\0")); self.assertEqual(struct.unpack_from("<7I", b, 18), (7, 6, 8192, 8192, 8192, 8192, 0xABCD)); self.assertEqual(b[46:55], b"TEXB0003\0")
        n, x = struct.unpack_from("<II", b, 55); self.assertEqual((n, x), (2, 0xFFFFFFFF)); p, sheets = 63, []
        for _ in range(n): a = struct.unpack_from("<IIIIii", b, p); self.assertEqual(a[:5], (1, 8192, 8192, 1, 8192 * 8192 // 2)); sheets.append(unlz4(b[p + 24:p + 24 + a[5]], a[4])); p += 24 + a[5]
        self.assertEqual(b[p:p + 9], b"TEXS0003\0"); fr, w, h = struct.unpack_from("<III", b, p + 9); self.assertEqual((fr, w, h), (90, 1280, 720)); t = [struct.unpack_from("<I7f", b, p + 21 + 32 * i) for i in range(fr)]; self.assertEqual(p + 21 + 32 * fr, len(b))
        self.assertEqual((t[0][0], t[0][2:], t[7][2:4], t[66][0], t[66][2:4]), (0, (0.0, 0.0, 1280.0, 0.0, 0.0, 720.0), (1280.0, 720.0), 1, (0.0, 0.0)))
        def block(i): s, _, x, y = t[i][:4]; o = (int(y) // 4 + 90) * 16384 + int(x) // 4 * 8; return sheets[s][o:o + 2560]
        self.assertGreater(len({block(i) for i in range(0, 90, 6)}), 3, "different moments of the video"); self.assertNotEqual(sheets[1][:8192], b"\0" * 8192)
    def test_sizes(self):
        self.assertEqual(T.frame_size(3840, 2160, 10), (1920, 1080)); self.assertEqual(T.frame_size(1072, 1126, 10)[1] % 4, 0); w, h = T.frame_size(1920, 1080, 60); self.assertLessEqual(w * h / 2 * 60 * 30, T.MAX_BYTES * 1.02); self.assertAlmostEqual(w / h, 16 / 9, 1)
    def test_layers_share_the_limit(self):
        a = T.frame_size(1920, 1080, 60, T.MAX_BYTES // 3); self.assertLess(a[0] * a[1] / 2 * 1800 * 3, T.MAX_BYTES * 1.03); two = os.path.join(self.t, "two"); os.makedirs(two)
        with open(os.path.join(two, "scene.pkg"), "wb") as f: f.write(pkg({**self.files, "materials/b.tex": self.files["materials/bg.tex"]}))
        seen, real = [], T.sheet_texture; T.sheet_texture = lambda m, u, o, limit: seen.append(limit) or o.write(b"x") and (1, 4, 4)
        try: T.convert(two, os.path.join(self.t, "two-out"))
        finally: T.sheet_texture = real
        self.assertEqual(seen, [T.MAX_BYTES // 2] * 2); self.assertTrue(issubclass(T.Unusable, ValueError))
    def test_damaged_packages_are_refused(self):
        p = os.path.join(self.t, "bad.pkg")
        for b in (b"", b"\x08\0\0\0PKGV0019\xff\xff\xff\xff", pkg(self.files)[:-50]):
            with open(p, "wb") as f: f.write(b)
            with self.assertRaises((ValueError, struct.error)): T.read_pkg(p)
    def test_stored_lz4(self):
        for n in (0, 1, 14, 15, 16, 269, 270, 271, 70000): b = bytes(i * 7 % 256 for i in range(n)); self.assertEqual(unlz4(T.lz4_store(b), n), b)

def put(root, rel, data=""):
    p = os.path.join(root, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8") as f: f.write(data)
    return p

class Steam(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.mkdtemp(); self.home = os.path.join(self.t, "home"); self.a = os.path.join(self.home, ".local/share/Steam"); self.b = os.path.join(self.t, "sd")
        put(self.a, "steamapps/libraryfolders.vdf", '"0" { "path" "%s" }\n"1" { "path" "%s" }' % (self.a, self.b))
        for n in ("Proton 9.0 (Beta)", "Proton 10.0", "Proton - Experimental"): put(self.a, "steamapps/common/%s/proton" % n)
        put(self.b, "steamapps/common/Proton 11.0/proton"); put(self.b, "steamapps/common/wallpaper_engine/wallpaper64.exe", "EXE"); put(self.b, "steamapps/common/wallpaper_engine/config.json", json.dumps({"steamuser": {"general": {"user": {"safemode": True, "fps": 15, "msaa": "none", "preset": "medium", "keep": 1}}}})); put(self.b, "steamapps/common/wallpaper_engine/version.json", "1"); put(self.b, "steamapps/common/wallpaper_engine/crash.mdmp", "BIG")
        W = "steamapps/workshop/content/431960"
        put(self.a, W + "/10/project.json", json.dumps({"type": "scene", "title": "One", "preview": "p.gif", "contentrating": "Mature", "general": {"properties": {"showclock": {"type": "bool", "value": True, "text": "Clock"}, "rain": {"type": "bool", "value": True, "text": "Rain"}, "x": {"type": "bool", "value": True, "text": "<b>音乐</b>"}}}})); put(self.a, W + "/10/scene.pkg"); put(self.a, W + "/10/p.gif", "GIF")
        put(self.b, W + "/11/project.json", json.dumps({"type": "Scene", "title": "Two"})); put(self.b, W + "/12/project.json", json.dumps({"type": "video", "file": "a.mp4"})); put(self.b, W + "/13/project.json", "{")
        self.out = os.path.join(self.t, "out")
    def test_everything_is_found_in_any_library(self):
        L = S.libraries(self.home); self.assertEqual(S.find_we(L), os.path.join(self.b, "steamapps/common/wallpaper_engine")); self.assertTrue(S.find_proton(L).endswith("Proton 11.0")); self.assertEqual([(s["id"], s["title"]) for s in S.scenes(L)], [("10", "One"), ("11", "Two")])
        shutil.rmtree(os.path.join(self.b, "steamapps/common/Proton 11.0")); self.assertTrue(S.find_proton(L).endswith("Proton 10.0"))
    def test_live_widgets_are_switched_off(self):
        s = S.scenes(S.libraries(self.home))[0]; self.assertEqual(S.quiet(s), {"showclock": False, "x": False})
    def test_private_copy_leaves_the_install_alone(self):
        we = S.find_we(S.libraries(self.home)); before = {n: open(os.path.join(we, n)).read() for n in os.listdir(we)}; d = os.path.join(self.t, "base", "we"); self.assertTrue(S.private_copy(we, d)); self.assertFalse(S.private_copy(we, d), "second run: nothing to do")
        c = json.load(open(os.path.join(d, "config.json")))["steamuser"]["general"]["user"]; self.assertEqual(c, {"safemode": False, "fps": 30, "msaa": "x4", "preset": "high", "keep": 1}); self.assertFalse(os.path.exists(os.path.join(d, "crash.mdmp"))); self.assertNotEqual(os.stat(os.path.join(we, "wallpaper64.exe")).st_ino, os.stat(os.path.join(d, "wallpaper64.exe")).st_ino)
        self.assertEqual(before, {n: open(os.path.join(we, n)).read() for n in os.listdir(we)}); put(we, "version.json", "22"); self.assertTrue(S.private_copy(we, d), "Wallpaper Engine was updated"); self.assertEqual(open(os.path.join(d, "version.json")).read(), "22")
    def test_output_folder_is_complete_or_absent(self):
        s = S.scenes(S.libraries(self.home))[0]; v = put(self.t, "loop.mp4", "VIDEO"); self.assertEqual(S.todo([s], self.out), [s]); os.makedirs(os.path.join(self.out, ".10.partial")); put(self.out, ".10.partial/junk")
        S.write_output(s, v, self.out); p = json.load(open(os.path.join(self.out, "10/project.json"), encoding="utf-8")); self.assertEqual((p["type"], p["file"], p["title"], p["preview"], p["contentrating"], p["source"]), ("video", "10-scene.mp4", "One (scene)", "p.gif", "Mature", {"workshopid": "10", "type": "scene"}))
        self.assertEqual(sorted(os.listdir(self.out)), ["10"]); self.assertEqual(sorted(os.listdir(os.path.join(self.out, "10"))), ["10-scene.mp4", "p.gif", "project.json"]); self.assertEqual(S.todo([s], self.out), []); put(self.out, "10/mine.txt", "x")
        with self.assertRaises(FileExistsError): S.write_output(s, v, self.out)
        self.assertTrue(os.path.exists(os.path.join(self.out, "10/mine.txt")))
    def test_missing_tools_are_named(self):
        m = S.missing({"gamescope": None, "Xwayland": "/x", "ffmpeg": "/x", "ffprobe": "/x"}, "libx264 hap", None, "/p", True); self.assertEqual(len(m), 2); self.assertIn("gamescope", m[0]); self.assertIn("Wallpaper Engine", m[1]); self.assertEqual(len(S.missing({"gamescope": "/x", "Xwayland": "/x", "ffmpeg": "/x", "ffprobe": "/x"}, "h264", "/w", None, False)), 4); self.assertEqual(S.missing({"gamescope": "/x", "Xwayland": "/x", "ffmpeg": "/x", "ffprobe": "/x"}, "libx264 hap", "/w", "/p", True), [])
    def test_black_or_flat_recordings_are_noticed(self):
        for src, flat in (("color=black", True), ("color=0x808080", True), ("testsrc2", False)):
            v = os.path.join(self.t, "x.mp4"); subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", src + (":" if "=" in src else "=") + "size=320x180:rate=30:duration=2", "-pix_fmt", "yuv420p", v], check=True); self.assertEqual(S.is_flat(v), flat, src)
    def test_loop_has_no_jump(self):
        v, o = os.path.join(self.t, "c.mp4"), os.path.join(self.t, "l.mp4"); subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc2=size=320x180:rate=30:duration=8", "-pix_fmt", "yuv420p", v], check=True); S.make_loop(v, o)
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", o, "-vf", "scale=64:36", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout; f = [raw[i:i + 2304] for i in range(0, len(raw), 2304)]; d = lambda a, b: sum(abs(x - y) for x, y in zip(a, b)) / 2304
        self.assertAlmostEqual(len(f) / 30, 6, 0); steps = sorted(d(f[i], f[i + 1]) for i in range(len(f) - 1)); self.assertLess(d(f[-1], f[0]), steps[-1] * 1.5 + 1)

if __name__ == "__main__":
    s = unittest.defaultTestLoader.loadTestsFromModule(sys.modules["__main__"]); r = unittest.TextTestRunner(verbosity=0).run(s); bad = len(r.failures) + len(r.errors)
    print(("FAILED " if bad else "ALL PASS ") + "%d passed, %d failed" % (r.testsRun - bad, bad)); sys.exit(1 if bad else 0)
