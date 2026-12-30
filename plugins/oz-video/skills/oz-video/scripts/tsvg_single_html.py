#!/usr/bin/env python3
"""Build ONE self-contained HTML that plays a TSVG film offline: the TSVG player, the film, and every file it uses
(narration .wav as it is, fonts, images, GSAP) embedded. Viewers just open the file in a browser: no server, no
install, no download at view time.

Usage: python3 tsvg_single_html.py film.tsvg -o renders/film.html [--player-version 0.15.0|latest] [--compress-audio]
The player is the skill's own copy (vendor/tsvg-<version>.js), the one the skill is tested with. --player-version
fetches another @dixitram/tsvg release from npm instead.
--compress-audio  only when the file must be small (email): .wav becomes .m4a, ~5x smaller. Not needed to play.
"""
import argparse, base64, glob, html, mimetypes, os, re, subprocess, sys, tarfile, tempfile, zipfile

ap = argparse.ArgumentParser()
ap.add_argument("doc"); ap.add_argument("-o", "--out", required=True)
ap.add_argument("--player-version"); ap.add_argument("--compress-audio", action="store_true")
a = ap.parse_args()

VENDOR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vendor")
CLI = os.path.join(VENDOR, "tsvg", "cli", "tsvg.mjs")

def player(ver):
    if not ver:
        f = glob.glob(os.path.join(VENDOR, "tsvg-*.js"))[0]
        return os.path.basename(f)[5:-3], open(f, encoding="utf-8").read()
    if ver == "latest":
        ver = subprocess.run(["npm", "view", "@dixitram/tsvg", "version"], capture_output=True, text=True, check=True, timeout=60).stdout.strip()
    f = os.path.expanduser(f"~/.cache/oz-video/tsvg-{ver}/tsvg.js")
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with tempfile.TemporaryDirectory() as td:
            subprocess.run(["npm", "pack", f"@dixitram/tsvg@{ver}", "--silent"], cwd=td, check=True, capture_output=True, timeout=120)
            with tarfile.open(glob.glob(os.path.join(td, "*.tgz"))[0]) as t:
                open(f, "wb").write(t.extractfile("package/tsvg.js").read())
    return ver, open(f, encoding="utf-8").read()

ver, js = player(a.player_version)
src = open(a.doc, encoding="utf-8").read()
base = os.path.dirname(os.path.abspath(a.doc))
if "<import" in src:
    # parts libraries (oz-flat, tsvg:charts): the TSVG CLI flattens them into plain TSVG with their files beside it,
    # so the page needs no library loader and stays offline.
    flat = tempfile.mkdtemp(prefix="tsvg-flat-")
    r = subprocess.run(["node", CLI, "pack", os.path.abspath(a.doc), "-o", os.path.join(flat, "f.tsvg.zip"), "--no-preview"],
                       capture_output=True, text=True, timeout=600)
    if r.returncode:
        sys.exit("could not flatten the film's <import>s:\n" + (r.stderr or r.stdout)[-1500:])
    zipfile.ZipFile(os.path.join(flat, "f.tsvg.zip")).extractall(flat)
    src, base = open(os.path.join(flat, "main.tsvg"), encoding="utf-8").read(), flat
web = bool(re.search(r"<tsvg\b[^>]*\bmode=\"web\"", src))
MIME = {".js": "text/javascript", ".mjs": "text/javascript", ".m4a": "audio/mp4", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".ttf": "font/ttf",
        ".otf": "font/otf", ".woff2": "font/woff2", ".woff": "font/woff", ".png": "image/png", ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp4": "video/mp4"}
embedded, missing, blocks = [], [], []
def embed(m):
    attr, path = m.group(1), m.group(2)
    if attr == "src" and path.startswith("http") and "<module" in m.string[max(0, m.start() - 80):m.start()]:
        sys.exit(f"<module src=\"{path}\"> needs internet: use gsap= in document(), or save the library next to the film")
    if path.startswith(("data:", "http:", "https:", "#", "tsvg:")) or "/" not in path and "." not in path:
        return m.group(0)
    f = os.path.normpath(os.path.join(base, html.unescape(path)))
    if not os.path.isfile(f):
        missing.append(path); return m.group(0)
    mt = MIME.get(os.path.splitext(f)[1].lower()) or mimetypes.guess_type(f)[0] or "application/octet-stream"
    if path not in [b[0] for b in blocks]:
        if a.compress_audio and f.lower().endswith(".wav"):
            small = os.path.join(tempfile.mkdtemp(), "a.m4a")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f, "-c:a", "aac", "-b:a", "96k", small], check=True)
            f, mt = small, "audio/mp4"
        embedded.append((path, os.path.getsize(f)))
        blocks.append((path, mt, base64.b64encode(open(f, "rb").read()).decode()))
    return m.group(0)   # keep the short path; the page swaps it for a blob: URL at load time
    # (the player's XML parser limits attribute values to 100 KB, so data: URIs don't fit)
src = re.sub(r'\b(src)="([^"]+)"', embed, src)
if missing:
    sys.exit(f"missing assets: {missing}")
title = re.search(r'title="([^"]*)"', src)
# everything is base64: a player or a film with <script> in it would otherwise end the page's own script tag
b64 = lambda t: base64.b64encode(t.encode("utf-8")).decode()
page = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="oz-video · TSVG player @dixitram/tsvg {ver}">
<title>{title.group(1) if title else 'Video'}</title>
<style>html,body{{margin:0;height:100%;background:#000}} body{{display:flex;align-items:center;justify-content:center}}
.tsvgp{{width:100vw;max-height:100vh;aspect-ratio:16/9}}</style>
</head><body>
<script src="data:text/javascript;charset=utf-8;base64,{b64(js)}"></script>
{"".join(f'<script type="application/octet-stream" data-asset="{html.escape(pth)}" data-mime="{mt}">{d}</script>' for pth, mt, d in blocks)}
<script type="application/octet-stream" id="film">{b64(src)}</script>
<script>
(async () => {{
  const bytes = (el) => {{ const bin = atob(el.textContent), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); el.remove(); return u8; }};
  let doc = new TextDecoder().decode(bytes(document.getElementById('film')));
  for (const s of document.querySelectorAll('script[data-asset]')) {{
    const url = URL.createObjectURL(new Blob([bytes(s)], {{ type: s.dataset.mime }}));
    doc = doc.split('src="' + s.dataset.asset + '"').join('src="' + url + '"');
  }}
  const box = document.createElement('div'); box.className = 'tsvgp-box';
  box.style.cssText = 'width:100%;aspect-ratio:16/9;max-height:100vh';
  document.body.appendChild(box);
  try {{ const p = new TSVGPlayer(box, {{ base: location.href, web: {str(web).lower()} }}); await p.load(doc); window.player = p; }}
  catch (e) {{ box.style.cssText = 'padding:16px;color:#c33;font:14px monospace;white-space:pre-wrap'; box.textContent = 'Could not start the video: ' + (e && e.message || e); console.error(e); }}
}})();
</script>
</body></html>
"""
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
open(a.out, "w", encoding="utf-8").write(page)
print(f"{a.out}: {len(page.encode())/1e6:.2f} MB · player {ver}{' · web mode' if web else ''} · embedded: " + ", ".join(f"{p} ({s/1e3:.0f} KB)" for p, s in embedded))
