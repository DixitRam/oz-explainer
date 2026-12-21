#!/usr/bin/env python3
"""Voice every scene of assets/vo/script.tsv with local Kokoro TTS and join them.

Usage: python3 join_narration.py [project_dir] [--voice af_heart] [--speed 1.0] [--lead 0.5] [--gap 0.6] [--tail 2.0] [--skip-tts]
Reads   <project>/assets/vo/script.tsv   (id<TAB>text per line)
Writes  <project>/assets/vo/<id>.wav, <project>/assets/narration.wav, <project>/assets/vo/starts.tsv (id, start, duration)
Needs   ffmpeg/ffprobe, npx hyperframes, and HYPERFRAMES_PYTHON pointing at a venv with kokoro-onnx.
--skip-tts re-joins existing clips (after fixing one line, delete its wav and run without --skip-tts: only missing clips are voiced).
"""
import argparse, os, subprocess, sys

ap = argparse.ArgumentParser()
ap.add_argument("project", nargs="?", default=".")
ap.add_argument("--voice", default="af_heart")
ap.add_argument("--speed", type=float, default=1.0, help="TTS speed, e.g. 1.08 to shorten ~8%% without rewriting")
ap.add_argument("--lead", type=float, default=0.5)
ap.add_argument("--gap", type=float, default=0.6)
ap.add_argument("--tail", type=float, default=2.0)
ap.add_argument("--skip-tts", action="store_true")
ap.add_argument("--loudness", type=float, default=-18.0, help="target integrated loudness (LUFS); ~-18 lands at the -20..-24 dB mean the QA step expects; 0 = off")
a = ap.parse_args()

vo = os.path.join(a.project, "assets", "vo")
rows = [l.rstrip("\n").split("\t", 1) for l in open(os.path.join(vo, "script.tsv"), encoding="utf-8") if l.strip()]

def dur(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).decode())

for sid, text in rows:
    out = os.path.join(vo, f"{sid}.wav")
    if os.path.exists(out) or a.skip_tts:
        continue
    print(f"tts {sid}", file=sys.stderr)
    subprocess.run(["npx", "hyperframes", "tts", text, "--voice", a.voice, "--speed", str(a.speed), "-o", out], check=True)

rate = 24000
def silence(name, secs):
    p = os.path.join(vo, name)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"anullsrc=r={rate}:cl=mono", "-t", f"{secs}", p], check=True)
    return p

lead, gap, tail = silence("_lead.wav", a.lead), silence("_gap.wav", a.gap), silence("_tail.wav", a.tail)
parts, starts, t = [lead], [], a.lead
for i, (sid, _) in enumerate(rows):
    p = os.path.join(vo, f"{sid}.wav"); d = dur(p)
    starts.append((sid, t, d)); parts.append(p); t += d
    parts.append(gap if i < len(rows) - 1 else tail); t += a.gap if i < len(rows) - 1 else a.tail

lst = os.path.join(vo, "_list.txt")
with open(lst, "w") as f:
    f.writelines(f"file '{os.path.abspath(p)}'\n" for p in parts)
out = os.path.join(a.project, "assets", "narration.wav")
af = ["-af", f"loudnorm=I={a.loudness}:TP=-1.5:LRA=11"] if a.loudness else []
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, *af, "-ar", str(rate), "-ac", "1", out], check=True)
with open(os.path.join(vo, "starts.tsv"), "w") as f:
    f.writelines(f"{s}\t{st:.2f}\t{d:.2f}\n" for s, st, d in starts)
print(f"narration.wav {dur(out):.2f}s, {len(rows)} scenes -> assets/vo/starts.tsv")
