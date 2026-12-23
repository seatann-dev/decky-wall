"""Wallpaper Engine scene packages: find video layers and turn them into animated sheets.

Under Proton, a scene's video layers never draw (Media Foundation and shared textures fail). Wallpaper Engine's own
animated textures, the kind it makes from imported GIFs, are plain textures and do draw. So each embedded MP4 becomes
such a texture: frames packed into 8192x8192 DXT1 sheets, a frame table, and SPRITESHEET switched on in the material.
Reads the Workshop's scene.pkg, writes a new one elsewhere. Standard library and ffmpeg only.
"""
import json, os, shutil, struct, subprocess, tempfile

SHEET, FPS, MAX_SECONDS, MAX_BYTES = 8192, 30, 60, 3 * 1024 ** 3  # MAX_BYTES: all layers of a scene together


class Unusable(ValueError):
    """The scene can't be prepared; the text is for the user."""


def read_pkg(path):
    """(magic, [(name, offset, size)]) with absolute offsets."""
    end = os.path.getsize(path)
    with open(path, "rb") as f:
        u = lambda: struct.unpack("<I", f.read(4))[0]
        magic = f.read(min(u(), 64)); n = u()
        if n > 100000:
            raise ValueError("not a scene package")
        out = []
        for _ in range(n):
            name = f.read(min(u(), 4096)).decode("utf-8"); out.append((name, u(), u()))
        base = f.tell()
    out = [(name, base + off, size) for name, off, size in out]
    if any(off + size > end for _, off, size in out):
        raise ValueError("scene package is cut short")
    return magic, out


def _video_at(f, name, off, size):
    """Where the MP4 starts inside a texture (relative), or None when this isn't a video texture."""
    if not name.endswith(".tex"):
        return None
    f.seek(off); head = f.read(260)
    i = head.find(b"ftyp")
    if head.startswith(b"TEXV") and 8 < i < 200 and struct.unpack("<I", head[i - 8:i - 4])[0] == size - (i - 4):
        return i - 4
    return None


def video_layers(path):
    _, ents = read_pkg(path)
    with open(path, "rb") as f:
        return [n for n, off, size in ents if _video_at(f, n, off, size) is not None]


def lz4_store(b):
    """b as one valid LZ4 block without compressing it (literals only): no lz4 module needed."""
    n = len(b)
    if n < 15:
        return bytes([n << 4]) + b
    n -= 15
    return b"\xf0" + b"\xff" * (n // 255) + bytes([n % 255]) + b


def frame_size(w, h, seconds, limit=MAX_BYTES):
    """Fits 1920x1080 (what gets recorded) and the memory limit, in whole 4x4 blocks."""
    k = min(1.0, 1920 / w, 1080 / h)
    if w * k * h * k / 2 * seconds * FPS > limit:
        k *= (limit / (w * k * h * k / 2 * seconds * FPS)) ** 0.5
    return max(4, int(w * k + 2) // 4 * 4), max(4, int(h * k + 2) // 4 * 4)


def sheet_texture(mp4, unknown, out, limit=MAX_BYTES):
    """Write the animated texture for a video file to `out`; returns (frames, width, height)."""
    q = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", mp4], capture_output=True, text=True, check=True)
    q = json.loads(q.stdout); s = q["streams"][0]
    seconds = min(MAX_SECONDS, float(q.get("format", {}).get("duration") or MAX_SECONDS) + 0.1)
    w, h = frame_size(int(s["width"]), int(s["height"]), seconds, limit)
    # HAP 1 is raw DXT1 behind a small header per frame: the only DXT1 encoder ffmpeg has
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-nostdin", "-i", mp4, "-map", "0:v:0", "-t", str(MAX_SECONDS), "-vf", f"fps={FPS},scale={w}:{h}:flags=lanczos,format=rgba",
                          "-c:v", "hap", "-format", "hap", "-compressor", "none", "-chunks", "1", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    cols, rows = SHEET // w, SHEET // h; per = cols * rows; bw, bh, line = w // 4 * 8, h // 4, SHEET // 4 * 8
    n, table, sheets, sheet = 0, bytearray(), 0, None

    def flush():
        c = lz4_store(bytes(sheet)); out.write(struct.pack("<IIIIii", 1, SHEET, SHEET, 1, len(sheet), len(c)) + c)
    out.write(b"TEXV0005\0TEXI0001\0" + struct.pack("<7I", 7, 2 | 4, SHEET, SHEET, SHEET, SHEET, unknown))  # DXT1; ClampUVs | IsGif
    out.write(b"TEXB0003\0"); count_at = out.tell(); out.write(struct.pack("<II", 0, 0xFFFFFFFF))
    while True:
        head = p.stdout.read(4)
        if len(head) < 4:
            break
        size, kind = head[0] | head[1] << 8 | head[2] << 16, head[3]
        if not size:
            size = struct.unpack("<I", p.stdout.read(4))[0]
        if kind != 0xAB or size != bw * bh:
            p.kill(); raise ValueError("unexpected frame from ffmpeg")
        fr = p.stdout.read(size)
        if len(fr) < size:
            break
        k = n % per
        if k == 0:
            if sheet is not None:
                flush()
            sheet = bytearray(SHEET * SHEET // 2); sheets += 1
        x, y = k % cols, k // cols
        for r in range(bh):
            o = (y * bh + r) * line + x * bw; sheet[o:o + bw] = fr[r * bw:(r + 1) * bw]
        table += struct.pack("<I7f", sheets - 1, 1.0 / FPS, x * w, y * h, w, 0, 0, h); n += 1
    if p.wait() or not n:
        raise Unusable("a video layer could not be read")
    flush()
    out.write(b"TEXS0003\0" + struct.pack("<III", n, w, h) + table)
    end = out.tell(); out.seek(count_at); out.write(struct.pack("<I", sheets)); out.seek(end)
    return n, w, h


def convert(src, dst):
    """Copy a Workshop scene folder to `dst` with its video layers as sheets. Returns the converted layers' names."""
    pkg = os.path.join(src, "scene.pkg"); magic, ents = read_pkg(pkg); os.makedirs(dst)
    for n in os.listdir(src):
        if n != "scene.pkg" and os.path.isfile(os.path.join(src, n)):
            shutil.copy2(os.path.join(src, n), os.path.join(dst, n))
    parts, done = {}, []; limit = MAX_BYTES // max(1, len(video_layers(pkg)))
    with tempfile.TemporaryDirectory(dir=dst) as td, open(pkg, "rb") as f:
        for name, off, size in ents:
            at = _video_at(f, name, off, size)
            if at is None:
                continue
            f.seek(off); unknown = struct.unpack_from("<I", f.read(46), 42)[0]
            mp4, tex = os.path.join(td, "layer.mp4"), os.path.join(td, "%d.tex" % len(done))
            with open(mp4, "wb") as o:
                f.seek(off + at); left = size - at
                while left:
                    b = f.read(min(1 << 20, left)); o.write(b); left -= len(b)
            with open(tex, "w+b") as o:
                sheet_texture(mp4, unknown, o, limit)
            parts[name] = tex; done.append(name)
        names = {n[len("materials/"):-len(".tex")] for n in done}
        for name, off, size in ents:  # a sheet only animates when its material says so, as in WE's own GIF layers
            if not (name.startswith("materials/") and name.endswith(".json")):
                continue
            f.seek(off)
            try:
                m = json.loads(f.read(size).decode("utf-8-sig"))
            except ValueError:
                continue
            hit = [p for p in (m.get("passes") or [] if isinstance(m, dict) else []) if isinstance(p, dict) and any(isinstance(t, str) and t in names for t in p.get("textures") or [])]
            for p in hit:
                p.setdefault("combos", {})["SPRITESHEET"] = 1
            if hit:
                parts[name] = json.dumps(m, ensure_ascii=False, indent="\t").encode("utf-8")
        size_of = lambda n, s: len(parts[n]) if isinstance(parts.get(n), bytes) else os.path.getsize(parts[n]) if n in parts else s
        if sum(size_of(n, s) for n, _, s in ents) >= 2 ** 32:
            raise Unusable("its video layers are too big")
        with open(os.path.join(dst, "scene.pkg"), "xb") as o:
            o.write(struct.pack("<I", len(magic)) + magic + struct.pack("<I", len(ents))); at = 0
            for n, _, s in ents:
                e = n.encode("utf-8"); z = size_of(n, s); o.write(struct.pack("<I", len(e)) + e + struct.pack("<II", at, z)); at += z
            for n, off, s in ents:
                if isinstance(parts.get(n), bytes):
                    o.write(parts[n])
                elif n in parts:
                    with open(parts[n], "rb") as g:
                        shutil.copyfileobj(g, o, 1 << 20)
                else:
                    f.seek(off)
                    while s:
                        b = f.read(min(1 << 20, s)); o.write(b); s -= len(b)
    return done
