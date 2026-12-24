#!/usr/bin/env python3
"""Static layout lint for a TSVG document: finds, without rendering, what looks broken inside cards.

  text past its box   a label wider than the card, pill, sticker or button it sits in, or closer than
                      `--pad` px to its edge (measured with the film's own font file)
  line past its box   a strike-through, underline or rule that starts inside a box and runs out of it
  text on text        two labels in one group whose boxes overlap

It reads every <group>'s direct children with plain numbers (expressions are skipped, so animated
positions are not judged here: look at mid-animation frames for those). A text or line belongs to the
smallest rect of the same group that contains its anchor point, so **wrap each beat (and each card) in
its own <group>**: a label is then measured against its own card, not a rect from another beat.

  python3 scripts/tsvg_lint.py film.tsvg [--pad 12]
Exit code 1 if anything is found.
"""
import argparse, os, sys
import xml.etree.ElementTree as ET

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tsvg_helpers import text_w   # noqa: E402


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("tsvg")
    ap.add_argument("--pad", type=float, default=12, help="minimum space between a label and its box edge")
    o = ap.parse_args()
    path = o.tsvg
    if "<import" in open(path, encoding="utf-8").read():
        # parts libraries (oz:, c:): lint the flattened film, where every part is plain shapes and text
        import glob, subprocess, tempfile, zipfile
        cli = (sorted(glob.glob(os.path.expanduser("~/.claude/plugins/cache/tsvg/tsvg/*/cli/tsvg.mjs"))) or [None])[-1]
        if not cli:
            sys.exit("the film <import>s libraries: the TSVG CLI is needed to flatten it before linting")
        flat = tempfile.mkdtemp(prefix="tsvg-lint-")
        subprocess.run(["node", cli, "pack", os.path.abspath(path), "-o", os.path.join(flat, "f.zip"), "--no-preview"],
                       check=True, capture_output=True, timeout=600)
        zipfile.ZipFile(os.path.join(flat, "f.zip")).extractall(flat)
        path = os.path.join(flat, "main.tsvg")
    root = ET.parse(path).getroot()
    base = os.path.dirname(os.path.abspath(path))
    fonts = {f.get("family"): os.path.join(base, f.get("src")) for f in root.iter("font") if f.get("src")}
    default_font = fonts.get(root.get("font")) or next(iter(fonts.values()), None)
    if not default_font or not os.path.exists(default_font):
        sys.exit(f"font file not found ({default_font}); text widths need it")

    found = []

    def tbox(t):
        x, y, size = num(t.get("x", 0)), num(t.get("y", 0)), num(t.get("size", 16))
        s = t.get("text") or (t.text or "")
        if None in (x, y, size) or not s or s.startswith("="):
            return None
        w = text_w(s.lstrip("\\"), size, int(num(t.get("weight", 400)) or 400), fonts.get(t.get("font"), default_font))
        al = t.get("align", "left")
        x0 = x - w / 2 if al in ("center", "middle") else x - w if al in ("right", "end") else x
        return (x0, y - size * 0.5, x0 + w, y + size * 0.5), s, size

    for g in root.iter():
        if g.tag in ("row", "col", "grid"):
            continue                 # auto layout places these children; tsvg check measures them with the real layout
        kids = list(g)
        rects = []
        for r in kids:
            if r.tag == "rect":
                v = [num(r.get(k)) for k in ("x", "y", "w", "h")]
                if None not in v and v[2] > 20 and v[3] > 20:
                    rects.append((v[0], v[1], v[0] + v[2], v[1] + v[3]))

        def owner(px, py):
            hits = [r for r in rects if r[0] <= px <= r[2] and r[1] <= py <= r[3]]
            return min(hits, key=lambda r: (r[2] - r[0]) * (r[3] - r[1])) if hits else None

        texts, texts_all = [], []
        for t in kids:
            if t.tag == "text":
                b = tbox(t)
                if not b:
                    continue
                (x0, y0, x1, y1), s, size = b
                texts_all.append((b[0], s))
                timed = t.get("when") or str(t.get("opacity", "")).startswith("=")
                if not timed:            # time-switched texts (typing, swaps) are never on screen together
                    texts.append((b[0], s))
                own = owner((x0 + x1) / 2 if t.get("align") in ("center", "middle") else (x0 if t.get("align", "left") == "left" else x1), (y0 + y1) / 2)
                if own:
                    room = min(x0 - own[0], own[2] - x1)
                    if room < o.pad:
                        what = "runs past" if room < 0 else "is too close to"
                        found.append(f'text past its box: "{s}" ({size:.0f} px) {what} the edge of its {own[2]-own[0]:.0f} px box by {abs(room):.0f} px (need {o.pad:.0f} px inside)')
            elif t.tag == "line":
                v = [num(t.get(k)) for k in ("x1", "y1", "x2", "y2")]
                if None in v:
                    continue
                if abs(v[1] - v[3]) > 2:      # only horizontal lines can be strikes/underlines; ticks and markers pass
                    continue
                own = owner((v[0] + v[2]) / 2, (v[1] + v[3]) / 2)
                if own:
                    out = max(own[0] - min(v[0], v[2]), max(v[0], v[2]) - own[2], own[1] - min(v[1], v[3]), max(v[1], v[3]) - own[3])
                    if out > 2:     # a stroke's round cap may overhang a little
                        near = [s for (bx0, by0, bx1, by1), s in texts_all if by0 <= (v[1] + v[3]) / 2 <= by1]
                        found.append(f"line past its box: a line{' through \"' + near[0] + '\"' if near else ''} runs {out:.0f} px out of its {own[2]-own[0]:.0f} px box (strike/underline only the text: strike())")
        for i, (a, sa) in enumerate(texts):
            for b, sb in texts[i + 1:]:
                if a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]:
                    found.append(f'text on text: "{sa}" overlaps "{sb}"')

    for f in dict.fromkeys(found):
        print(f)
    print(f"{len(set(found))} findings")
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
