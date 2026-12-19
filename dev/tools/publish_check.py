# Pre-release privacy check (AI-TRANSPARENCY-GUIDE step 4). Usage: python3 publish_check.py REPO_ROOT
# Fails (exit 1) on: a PC path, an email address, a key-like string, or a web host in the shipped code
# that the README's "Web host" table does not list.
# Personal words (your real name, etc.) are read from ~/.config/decky-wall/personal-words.txt (one per line,
# outside the repo so they are never published); a hit is reported as a WARNING for you to decide on.
import os, re, subprocess, sys

root = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
SHIPPED = re.compile(r"^(dev/src/.*|index\.html|docs/index\.html|video-wallpaper-selector\.html|live-wallpaper-selector\.html|decky-wall\.desktop)$")
HOST_OK = {"localhost", "www.w3.org"}  # Decky's own local server; the SVG namespace (not a request)
PATH_RE = re.compile(r"(/home/[A-Za-z0-9_.-]+|/var/home/|[A-Za-z]:\\\\?Users\\\\?)")
MAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}")
MAIL_OK = re.compile(r"^(noreply@anthropic\.com|git@github\.com|[^@]+@users\.noreply\.github\.com)$")
KEY_RE = re.compile(r"(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|\b[0-9a-f]{40,}\b)")
HOST_RE = re.compile(r"https?://([A-Za-z0-9.-]+)")

files = subprocess.run(["git", "-C", root, "ls-files"], capture_output=True, text=True, check=True).stdout.split("\n")
readme = open(os.path.join(root, "README.md"), encoding="utf-8").read()
m = re.search(r"\| Web host \|.*?\n((?:\|.*\n)+)", readme)
listed = set(re.findall(r"[a-z0-9-]+(?:\.[a-z0-9-]+)+", m.group(1))) if m else set()
words_f = os.path.expanduser("~/.config/decky-wall/personal-words.txt")
words = [w.strip() for w in open(words_f, encoding="utf-8")] if os.path.exists(words_f) else []
words = [w for w in words if w]

errors, warns = [], []
for f in filter(None, files):
    if f == "dev/tools/publish_check.py": continue  # its own patterns would match themselves
    p = os.path.join(root, f)
    try: t = open(p, encoding="utf-8").read()
    except (UnicodeDecodeError, IsADirectoryError, FileNotFoundError): continue  # binaries (gif, png, mp4)
    for x in PATH_RE.findall(t): errors.append("%s: PC path %r" % (f, x))
    for x in MAIL_RE.findall(t):
        if not MAIL_OK.match(x): errors.append("%s: email %r" % (f, x))
    for x in KEY_RE.findall(t): errors.append("%s: key-like string %r..." % (f, x[:12]))
    for w in words:
        if re.search(re.escape(w), t, re.I): warns.append("%s: personal word #%d" % (f, words.index(w) + 1))
    if SHIPPED.match(f):
        for h in set(HOST_RE.findall(t)):
            if h not in HOST_OK and h not in listed: errors.append("%s: web host %s is not in the README's Web host table" % (f, h))

for w in warns: print("WARNING", w)
for e in errors: print("FAIL", e)
print(("FAILED %d problem(s)" % len(errors)) if errors else "PUBLISH CHECK PASS (%d files, hosts listed: %s)" % (len([f for f in files if f]), ", ".join(sorted(listed))))
sys.exit(1 if errors else 0)
