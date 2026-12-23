#!/usr/bin/env python3
"""Is the film alive? Measures, frame by frame, how often something moves (caption band left out).

Measured on 13 reference films (5 AWS + Visa, Mastercard, Google Cloud, Semtech, ServiceNow, Climeworks,
Okta, Siemens), 30 fps, caption band left out. Films that feel alive: still in 1-13% of the film, longest
mid-film freeze <= 2.5 s, moving in 65-95% of frames; the end card may hold ~5 s. Films that read as
slideshows (Okta 35% still, Siemens 22%, our faded-label test 36%) fail exactly these numbers.

  python3 scripts/motion_check.py renders/film.mp4            # HyperFrames MP4
  tsvg export film.tsvg -o qa/film.mp4 && python3 scripts/motion_check.py qa/film.mp4   # TSVG
  options: --min 65 (% of frames moving)  --max-share 12 (% of film still)  --max-still 2.5 (s, one freeze)
         --skip-start 1  --skip-end 5 (end card)
Prints every frozen stretch with its time, so you know where to add life. Exit 1 if under the bar.
"""
import argparse, subprocess, sys
import numpy as np


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--min", type=float, default=65)
    ap.add_argument("--max-share", type=float, default=12)
    ap.add_argument("--max-still", type=float, default=2.5)
    ap.add_argument("--skip-start", type=float, default=1.0)
    ap.add_argument("--skip-end", type=float, default=5.0, help="the end card may hold")
    ap.add_argument("--fps", type=int, default=30)
    o = ap.parse_args()
    W, H = 320, 148
    cmd = ["ffmpeg", "-v", "error", "-i", o.video, "-vf",
           f"fps={o.fps},crop=iw:ih*0.82:0:0,scale={W}:{H},format=gray", "-f", "rawvideo", "-"]
    raw = subprocess.run(cmd, capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.int16)
    if len(fr) < 2:
        sys.exit("no frames decoded")
    d = (np.abs(np.diff(fr, axis=0)) > 8).mean(axis=(1, 2))
    t = np.arange(1, len(fr)) / o.fps
    keep = (t >= o.skip_start) & (t <= t[-1] - o.skip_end)
    moving = d > 0.0004
    pct = 100 * moving[keep].mean()
    stills, start = [], None
    for ti, m, k in zip(t, moving, keep):
        if k and not m and start is None:
            start = ti
        elif (m or not k) and start is not None:
            stills.append((start, ti)); start = None
    if start is not None:
        stills.append((start, t[keep][-1]))
    span = float(keep.sum()) / o.fps
    over1 = [(a, b) for a, b in stills if b - a > 1.0]
    share = 100 * sum(b - a for a, b in over1) / max(span, 1e-6)
    long = [(a, b) for a, b in over1 if b - a > o.max_still]
    ok = pct >= o.min and share <= o.max_share and not long
    print(f"{o.video}: {'PASS' if ok else 'FAIL'}")
    print(f"  moving in {pct:.0f}% of frames (bar >= {o.min:g}%)")
    print(f"  still {share:.0f}% of the film in freezes over 1 s (bar <= {o.max_share:g}%; alive refs 1-13%, slideshows 22-36%)")
    print(f"  freezes over {o.max_still:g} s: {len(long)} (bar 0)")
    for a, b in over1:
        tag = "TOO LONG" if b - a > o.max_still else "ok if it is a deliberate beat"
        print(f"    {a:6.2f}-{b:6.2f} s  {b - a:.1f} s  {tag}: add a consequence or ambient layer (flow, breathing value, drift, next element early)")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
