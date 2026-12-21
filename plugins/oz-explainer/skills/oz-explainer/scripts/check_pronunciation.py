#!/usr/bin/env python3
"""Agents can't listen: transcribe each scene clip and diff it against the script to catch mispronunciations.

Usage: python3 check_pronunciation.py [project_dir]
Reads assets/vo/script.tsv and assets/vo/<id>.wav; runs `npx hyperframes transcribe` per clip in a temp dir.
Prints, per scene, words the ASR heard differently ("Postgres" heard as "posters"). For each real
mismatch, respell the word in script.tsv (e.g. "Post-gress", "A-Q-I"), delete that scene's wav, re-run
join_narration.py. Numbers are compared as digits ("twenty-four" == "24"); harmless ASR spellings may show too.
"""
import difflib, json, os, re, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hf_helpers import Project, numbers_to_digits

proj = sys.argv[1] if len(sys.argv) > 1 else "."
vo = os.path.join(proj, "assets", "vo")
rows = [l.rstrip("\n").split("\t", 1) for l in open(os.path.join(vo, "script.tsv"), encoding="utf-8") if l.strip()]
norm = lambda t: [x for x in (Project._norm(w) for w in numbers_to_digits(re.findall(r"[\w.\-']+", t))) if x]
bad = 0
for sid, text in rows:
    wav = os.path.abspath(os.path.join(vo, f"{sid}.wav"))
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(["npx", "hyperframes", "transcribe", wav, "--dir", td, "--json"], capture_output=True, text=True)
        found = [os.path.join(r, f) for r, _, fs in os.walk(td) for f in fs if f.endswith(".json")]
        side = os.path.join(os.path.dirname(wav), "transcript.json")
        path = found[0] if found else (side if os.path.exists(side) else None)
        if not path:
            print(f"{sid}: transcription failed"); continue
        d = json.load(open(path)); ws = d if isinstance(d, list) else d.get("words", [])
        if path == side: os.remove(side)
    heard = norm(" ".join(w["text"] for w in ws)); want = norm(text)
    diffs = [(want[i1:i2], heard[j1:j2]) for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, want, heard).get_opcodes() if op != "equal"]
    if diffs:
        bad += 1
        print(f"{sid}: " + "; ".join(f"said {' '.join(a) or '∅'!r} heard {' '.join(b) or '∅'!r}" for a, b in diffs))
    else:
        print(f"{sid}: ok")
print(f"{bad} scene(s) with differences")
