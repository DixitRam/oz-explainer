#!/usr/bin/env python3
"""Zip a HyperFrames project for someone else to render (claude.ai, non-developers): no MP4 is made here.

Usage: python3 package_hyperframes.py [project_dir] -o renders/<name>-hyperframes.zip
Keeps index.html, compositions/, assets/ (narration, fonts, images), meta.json, hyperframes.json, package.json,
the working docs (FACTS/SCRIPT/SPEC/REVIEW .md); drops renders/, qa/, node_modules/, caches, raw downloads.
Writes RENDER.md into the zip: how to preview and render it on a machine with Node.
"""
import argparse, os, zipfile

ap = argparse.ArgumentParser(); ap.add_argument("project", nargs="?", default="."); ap.add_argument("-o", "--out", required=True)
a = ap.parse_args()
root = os.path.abspath(a.project)
SKIP_DIRS = {"renders", "qa", "node_modules", ".cache", ".git", "snapshots", "__pycache__", "sources_raw"}
SKIP_EXT = {".mp4", ".mov", ".log", ".pyc"}
RENDER = """# Render this film

This is a HyperFrames project (HTML + GSAP). Nothing to install inside the zip.

1. Unzip, open a terminal in the folder (needs Node 22+ and ffmpeg).
2. Preview and tweak: `npx hyperframes preview`  (or open the folder in the HyperFrames desktop app)
3. Render the MP4: `npx hyperframes render --output film.mp4`

The narration is already in `assets/`; the working docs (FACTS, SCRIPT, SPEC, REVIEW) explain every choice.
"""
os.makedirs(os.path.dirname(os.path.abspath(a.out)) or ".", exist_ok=True)
n = 0
with zipfile.ZipFile(a.out, "w", zipfile.ZIP_DEFLATED) as z:
    for d, dirs, files in os.walk(root):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not x.startswith(".")]
        for f in files:
            p = os.path.join(d, f)
            if os.path.splitext(f)[1].lower() in SKIP_EXT or os.path.abspath(p) == os.path.abspath(a.out): continue
            z.write(p, os.path.relpath(p, root)); n += 1
    z.writestr("RENDER.md", RENDER)
print(f"{a.out}: {n} files, {os.path.getsize(a.out)/1e6:.2f} MB")
