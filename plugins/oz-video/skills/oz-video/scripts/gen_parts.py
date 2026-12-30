#!/usr/bin/env python3
"""gen.py for a film written by several agents at the same time. Copy it into the project as gen.py.

    look.py          written by the lead first: palette, sizes, shared drawings, helper functions, TITLE
    parts/a.py ...   one file per builder. Each has  SCENES = ["s1", "s2"]  and  def build(P): return xml, js
                       xml = {"s1": "<...>", "s2": "<...>"}   the inside of each scene (el(...) strings joined)
                       js  = GSAP lines for these scenes ("" for none); times in video seconds
                           There is no cue.name here: use an f-string, f"tl.to($('s1_x'), {{ x: 9 }}, {P.cue('zero')});"
                     ids start with the scene id ("s2_card"), so two builders never use the same one.
    PART=a python3 gen.py   writes film-a.tsvg: the whole film's timing and narration, but only part a's pictures.
    python3 gen.py          writes film.tsvg: everything.
Scene lengths, captions, logo and narration come from assets/, so every part is in sync by itself."""
import glob, importlib.util, json, os, subprocess, sys
SKILL = os.environ.get("OZ_SKILL") or "@@SKILL@@"
sys.path[:0] = [os.path.join(SKILL, "scripts"), "."]
from tsvg_helpers import *
from hf_helpers import Project
import look

P, only = Project("."), os.environ.get("PART")
ids = list(P.starts); end = P.end_time()
begins = [0.0] + [P.starts[s][0] - 0.3 for s in ids[1:]] + [end]        # a scene starts 0.3 s before its first word
inside, js, owner = {}, [], {}
for f in sorted(glob.glob("parts/*.py")):
    name = os.path.basename(f)[:-3]
    if only and name != only:
        continue
    spec = importlib.util.spec_from_file_location("part_" + name, f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    xml, code = m.build(P)
    for s in m.SCENES:
        if s not in ids: sys.exit(f"{f}: scene {s} is not in script.tsv")
        if s in owner: sys.exit(f"{f}: scene {s} is already in parts/{owner[s]}.py")
        if s not in xml: sys.exit(f"{f}: build() returned nothing for scene {s}")
        owner[s] = name; inside[s] = xml[s]
    if code.strip():
        js.append("{\n" + code.strip() + "\n}")                         # a block: names don't clash between parts
missing = [s for s in ids if s not in inside]
if missing and not only:
    sys.exit(f"no part draws {', '.join(missing)}")
scenes = "\n".join(el("scene", [inside[s]] if inside.get(s) else None, id=s, dur=round(begins[i + 1] - begins[i], 3)) for i, s in enumerate(ids))
fixes = ["--fix", "fixes.json"] if os.path.exists("fixes.json") else []
caps = json.loads(subprocess.run([sys.executable, os.path.join(SKILL, "scripts", "captions.py"), "assets/transcript.json", *fixes],
                                 check=True, capture_output=True, text=True).stdout)
logo_assets, logo = corner_logo(getattr(look, "LOGO_UNTIL", end), dark=getattr(look, "DARK", ()))
doc = document(look.TITLE, scenes, overlay_xml=logo + captions_overlay(caps, dark=getattr(look, "DARK", ())),
               extra_assets=logo_assets + getattr(look, "ASSETS", ""), extra_defs=getattr(look, "XML_DEFS", ""), gsap="\n".join(js) or None)
out = f"film-{only}.tsvg" if only else "film.tsvg"
open(out, "w", encoding="utf-8").write(finalize(doc))
mine = [i for i, s in enumerate(ids) if s in inside]
if only: print(f"{out}: {', '.join(ids[i] for i in mine)}"); open(f".range-{only}", "w").write(";".join(f"{begins[i]:.2f},{begins[i + 1]:.2f}" for i in mine))
