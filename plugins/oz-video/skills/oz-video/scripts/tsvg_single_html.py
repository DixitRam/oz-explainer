#!/usr/bin/env python3
"""Build ONE self-contained HTML that plays a TSVG film offline: the latest TSVG player from npm
(@dixitram/tsvg) inlined, the .tsvg document inlined, and every asset it references (narration audio,
fonts, images) embedded as data: URIs. Viewers just open the file in a browser: no server, no install,
no download at view time.

Usage: python3 tsvg_single_html.py film.tsvg -o renders/film.html [--player-version latest] [--libs]
  --libs   also inline tsvg-libs.js (only if the document <import>s a tsvg:<lib>; adds ~3 MB)
The player is fetched once with `npm pack` into ~/.cache/oz-video/tsvg-<version>/.
"""
import argparse, base64, html, mimetypes, os, re, subprocess, sys, tarfile, tempfile

ap = argparse.ArgumentParser()
ap.add_argument("doc"); ap.add_argument("-o", "--out", required=True)
ap.add_argument("--player-version", default="latest"); ap.add_argument("--libs", action="store_true")
a = ap.parse_args()

VENDOR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vendor")

def vendored():
    """Bundled copy (MIT) for sandboxes without npm or network, e.g. claude.ai."""
    js = sorted(f for f in os.listdir(VENDOR) if re.match(r"tsvg-[\d.]+\.js$", f))[-1]
    d = tempfile.mkdtemp(); open(os.path.join(d, "tsvg.js"), "w").write(open(os.path.join(VENDOR, js)).read())
    return js[5:-3] + " (bundled)", d

def player(ver):
    try:
        if ver == "latest":
            ver = subprocess.run(["npm", "view", "@dixitram/tsvg", "version"], capture_output=True, text=True, check=True, timeout=60).stdout.strip()
        d = os.path.expanduser(f"~/.cache/oz-video/tsvg-{ver}")
        if not os.path.exists(os.path.join(d, "tsvg.js")):
            os.makedirs(d, exist_ok=True)
            with tempfile.TemporaryDirectory() as td:
                subprocess.run(["npm", "pack", f"@dixitram/tsvg@{ver}", "--silent"], cwd=td, check=True, capture_output=True, timeout=120)
                tgz = [f for f in os.listdir(td) if f.endswith(".tgz")][0]
                with tarfile.open(os.path.join(td, tgz)) as t:
                    for m in t.getmembers():
                        if m.name in ("package/tsvg.js", "package/tsvg-libs.js"):
                            m.name = os.path.basename(m.name); t.extract(m, d)
        return ver, d
    except Exception as e:
        if a.libs: sys.exit(f"--libs needs npm ({e})")
        print(f"npm unavailable ({type(e).__name__}); using the bundled player", file=sys.stderr)
        return vendored()

ver, pdir = player(a.player_version)
src = open(a.doc, encoding="utf-8").read()
base = os.path.dirname(os.path.abspath(a.doc))
if "<import" in src and not a.libs:
    # parts libraries (oz-flat, tsvg:charts): let the TSVG CLI flatten them into plain TSVG with their files beside it,
    # so the page needs no library loader and stays offline.
    import glob, zipfile
    cli = (sorted(glob.glob(os.path.expanduser("~/.claude/plugins/cache/tsvg/tsvg/*/cli/tsvg.mjs"))) or [None])[-1]
    if not cli:
        sys.exit("the film <import>s libraries: install the TSVG CLI (tsvg plugin) to flatten them, or pass --libs")
    flat = tempfile.mkdtemp(prefix="tsvg-flat-")
    subprocess.run(["node", cli, "pack", os.path.abspath(a.doc), "-o", os.path.join(flat, "f.tsvg.zip"), "--no-preview"],
                   check=True, capture_output=True, timeout=600)
    zipfile.ZipFile(os.path.join(flat, "f.tsvg.zip")).extractall(flat)
    src, base = open(os.path.join(flat, "main.tsvg"), encoding="utf-8").read(), flat
    print("flattened the film's <import>s with the TSVG CLI", file=sys.stderr)
MIME = {".m4a": "audio/mp4", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg", ".ttf": "font/ttf",
        ".otf": "font/otf", ".woff2": "font/woff2", ".woff": "font/woff", ".png": "image/png", ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp4": "video/mp4"}
embedded, missing, blocks = [], [], []
def embed(m):
    attr, path = m.group(1), m.group(2)
    if path.startswith(("data:", "http:", "https:", "#", "tsvg:")) or "/" not in path and "." not in path:
        return m.group(0)
    f = os.path.normpath(os.path.join(base, html.unescape(path)))
    if not os.path.isfile(f):
        missing.append(path); return m.group(0)
    mt = MIME.get(os.path.splitext(f)[1].lower()) or mimetypes.guess_type(f)[0] or "application/octet-stream"
    embedded.append((path, os.path.getsize(f)))
    if path not in [b[0] for b in blocks]:
        blocks.append((path, mt, base64.b64encode(open(f, "rb").read()).decode()))
    return m.group(0)   # keep the short path; the page swaps it for a blob: URL at load time
    # (the player's XML parser limits attribute values to 100 KB, so data: URIs don't fit)
src = re.sub(r'\b(src)="([^"]+)"', embed, src)
if missing:
    sys.exit(f"missing assets: {missing}")
src = re.sub(r"^<\?xml[^>]*\?>\s*", "", src)
if "</script" in src.lower():
    sys.exit("document contains '</script': cannot inline safely")
js = open(os.path.join(pdir, "tsvg.js"), encoding="utf-8").read()
libs = open(os.path.join(pdir, "tsvg-libs.js"), encoding="utf-8").read() if a.libs else ""
title = re.search(r'title="([^"]*)"', src)
page = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="oz-video · TSVG player @dixitram/tsvg {ver}">
<title>{title.group(1) if title else 'Video'}</title>
<style>html,body{{margin:0;height:100%;background:#000}} body{{display:flex;align-items:center;justify-content:center}}
.tsvgp{{width:100vw;max-height:100vh;aspect-ratio:16/9}}</style>
</head><body>
<script>{js}</script>
{f"<script>{libs}</script>" if libs else ""}
{"".join(f'<script type="application/octet-stream" data-asset="{html.escape(pth)}" data-mime="{mt}">{b64}</script>' for pth, mt, b64 in blocks)}
<script type="text/tsvg" id="film">
{src}
</script>
<script>
(async () => {{
  let doc = document.getElementById('film').textContent;
  for (const s of document.querySelectorAll('script[data-asset]')) {{
    const bin = atob(s.textContent), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u8], {{ type: s.dataset.mime }}));
    doc = doc.split('src="' + s.dataset.asset + '"').join('src="' + url + '"');
  }}
  const box = document.createElement('div'); box.className = 'tsvgp-box';
  box.style.cssText = 'width:100%;aspect-ratio:16/9;max-height:100vh';
  document.body.appendChild(box);
  try {{ const p = new TSVGPlayer(box, {{ base: location.href }}); await p.load(doc); window.player = p; }}
  catch (e) {{ box.style.cssText = 'padding:16px;color:#c33;font:14px monospace;white-space:pre-wrap'; box.textContent = 'Could not start the video: ' + (e && e.message || e); console.error(e); }}
}})();
</script>
</body></html>
"""
os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
open(a.out, "w", encoding="utf-8").write(page)
print(f"{a.out}: {len(page.encode())/1e6:.2f} MB · player {ver} · embedded: " + ", ".join(f"{p} ({s/1e3:.0f} KB)" for p, s in embedded))
