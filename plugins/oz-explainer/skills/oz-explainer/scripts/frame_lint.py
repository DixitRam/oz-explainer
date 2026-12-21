#!/usr/bin/env python3
"""Pixel lint for snapshot frames (TSVG or HyperFrames, 1920x1080 PNGs).

Finds the layout faults a viewer sees first, which `check` cannot see in a camera world:
  edge      content cut by the frame edge (a neighbour peeking in, a panel running off-frame)
  logo      something other than the corner logo in the logo zone (x > 1560, y < 150)
  captions  anything other than the caption line in the caption band (y > 890)

It knows nothing about the film: it compares pixels with the frame's ground colour.
So it reports, you judge. Run it on HOLD frames (camera at rest); a frame in the
middle of a camera move may legitimately cut things at the edge.

  python3 scripts/frame_lint.py qa/r1                 # every PNG in the folder
  python3 scripts/frame_lint.py qa/r1/t0024.5.png ... # some frames
  options: --no-logo (film has no corner logo)  --caption-y 956  --caption-size 38
           --json report.json  --marks qa/r1/lint   (writes frames with red boxes)
Exit code 1 if any frame has a finding.
"""
import argparse, glob, json, os, sys

import numpy as np
from PIL import Image, ImageDraw

INK = 40      # channel difference from the ground that counts as drawn content (text, outlines, fills)
EDGE = 3      # border strip width, px
EDGE_MIN = 8  # ink pixels in a strip before it counts as a cut


def ground_of(a):
    q = (a[::4, ::4] // 8).reshape(-1, 3)
    vals, counts = np.unique(q, axis=0, return_counts=True)
    return vals[counts.argmax()].astype(int) * 8 + 4


def ink_mask(a, ground):
    return np.abs(a.astype(int) - ground).max(axis=2) > INK


def spans(mask1d, gap=6):
    idx = np.flatnonzero(mask1d)
    if idx.size == 0:
        return []
    out, s, p = [], idx[0], idx[0]
    for i in idx[1:]:
        if i - p > gap:
            out.append((int(s), int(p)))
            s = i
        p = i
    out.append((int(s), int(p)))
    return out


def lint(path, logo=True, cap_y=956, cap_size=38):
    a = np.asarray(Image.open(path).convert("RGB"))
    H, W = a.shape[:2]
    sx, sy = W / 1920, H / 1080
    g = ground_of(a)
    m = ink_mask(a, g)
    found = []

    if (~m).mean() < 0.35:   # full-bleed photo or footage: no ground to judge against
        return [{"kind": "skipped", "box": (0, 0, 0, 0), "msg": "full-bleed frame, not linted (look at it yourself)"}]

    # 1. edge cuts. A band running edge to edge (a title bar, a full-width strip) is a design choice, not a cut.
    L, R = m[:, :EDGE].any(axis=1), m[:, -EDGE:].any(axis=1)
    T, B = m[:EDGE, :].any(axis=0), m[-EDGE:, :].any(axis=0)
    rows_band, cols_band = L & R & m.mean(axis=1).__gt__(0.97), T & B & m.mean(axis=0).__gt__(0.97)
    strips = {"left": L & ~rows_band, "right": R & ~rows_band, "top": T & ~cols_band, "bottom": B & ~cols_band}
    for side, line in strips.items():
        if line.sum() >= EDGE_MIN:
            for s, e in spans(line, gap=40):
                if e - s + 1 >= EDGE_MIN:
                    box = {"left": (0, s, 60, e), "right": (W - 60, s, W, e),
                           "top": (s, 0, e, 60), "bottom": (s, H - 60, e, H)}[side]
                    found.append({"kind": "edge", "side": side, "box": box,
                                  "msg": f"content cut by the {side} edge at {s}-{e} px"})

    # 2. logo zone (logo itself: right 96, top 54, 220x65, padded)
    if logo:
        x0, y1 = int(1560 * sx), int(150 * sy)
        zone = m[:y1, x0:].copy()
        lx0, lx1 = int((1920 - 96 - 220 - 10) * sx) - x0, int((1920 - 96 + 10) * sx) - x0
        ly0, ly1 = int((54 - 10) * sy), int((54 + 65 + 10) * sy)
        zone[max(ly0, 0):ly1, max(lx0, 0):lx1] = False
        zone[:, -EDGE:] = False; zone[:EDGE, :] = False   # edges reported above
        if zone.sum() > 30:
            ys, xs = np.nonzero(zone)
            found.append({"kind": "logo", "box": (int(xs.min() + x0), int(ys.min()), int(xs.max() + x0), int(ys.max())),
                          "msg": f"{int(zone.sum())} px of content in the logo zone"})

    # 3. caption band: everything below y=890 except the caption line itself
    band0 = int(890 * sy)
    c0, c1 = int((cap_y - cap_size * 0.75) * sy), int((cap_y + cap_size * 0.75) * sy)
    band = m[band0:, :].copy()
    band[:, :EDGE] = band[:, -EDGE:] = False; band[-EDGE:, :] = False
    cols = m[c0:c1, :].any(axis=0)
    cap = [sp for sp in spans(cols, gap=int(45 * sx)) if sp[0] < W / 2 + 40 and sp[1] > W / 2 - 40]
    if cap:   # the caption is the run of text through the centre
        s, e = cap[0]
        band[c0 - band0:c1 - band0, max(s - 12, 0):e + 12] = False
    if band.sum() > 40:
        ys, xs = np.nonzero(band)
        found.append({"kind": "captions", "box": (int(xs.min()), int(ys.min() + band0), int(xs.max()), int(ys.max() + band0)),
                      "msg": f"{int(band.sum())} px of content in the caption band besides the caption"})
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("paths", nargs="+")
    ap.add_argument("--no-logo", action="store_true")
    ap.add_argument("--caption-y", type=float, default=956)
    ap.add_argument("--caption-size", type=float, default=38)
    ap.add_argument("--json")
    ap.add_argument("--marks")
    o = ap.parse_args()
    files = []
    for p in o.paths:
        files += sorted(glob.glob(os.path.join(p, "*.png"))) if os.path.isdir(p) else [p]
    files = [f for f in files if "contact-sheet" not in f]
    report, bad = {}, 0
    for f in files:
        r = lint(f, not o.no_logo, o.caption_y, o.caption_size)
        report[os.path.basename(f)] = r
        if r and r[0]["kind"] == "skipped":
            print(f"{os.path.basename(f)}: {r[0]['msg']}")
            continue
        if r:
            bad += 1
            print(f"{os.path.basename(f)}: " + "; ".join(x["msg"] for x in r))
            if o.marks:
                os.makedirs(o.marks, exist_ok=True)
                im = Image.open(f).convert("RGB"); d = ImageDraw.Draw(im)
                for x in r:
                    d.rectangle(x["box"], outline=(230, 30, 30), width=5)
                im.save(os.path.join(o.marks, os.path.basename(f)))
    print(f"{bad}/{len(files)} frames with findings")
    if o.json:
        json.dump(report, open(o.json, "w"), indent=1)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
