#!/usr/bin/env python3
"""The whole voice step in one command: voice every scene of assets/vo/script.tsv (local Kokoro, loaded once),
join the clips, get word times, and list the words that sound wrong.

Usage: python3 join_narration.py [project_dir] [--voice af_heart] [--speed 1.0] [--lead 0.5] [--gap 0.6] [--tail 2.0]
                                 [--skip-tts] [--no-transcribe]
Reads   <project>/assets/vo/script.tsv        (id<TAB>text per line)
Writes  assets/vo/<id>.wav, assets/narration.wav (24 kHz mono: used as it is, no conversion),
        assets/vo/starts.tsv (id, start, duration), assets/transcript.json (the script's words with their times)
Re-run it after any script edit: only the lines whose text, voice or speed changed are voiced again. A clip you
recorded or replaced yourself is never overwritten (delete it to get the Kokoro voice back).
Needs a venv with kokoro-onnx + soundfile (setup.sh makes it) and npx hyperframes for the word times.
"""
import argparse, difflib, hashlib, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
RATE = 24000
VENV = os.environ.get("HYPERFRAMES_PYTHON") or os.path.expanduser(
    os.path.join(os.environ.get("KOKORO_VENV", "~/.venvs/kokoro"), "bin", "python"))

ap = argparse.ArgumentParser()
ap.add_argument("project", nargs="?", default=".")
ap.add_argument("--voice", default="af_heart")
ap.add_argument("--speed", type=float, default=1.0, help="TTS speed, e.g. 1.08 to shorten ~4%% without rewriting")
ap.add_argument("--lead", type=float, default=0.5)
ap.add_argument("--gap", type=float, default=0.6)
ap.add_argument("--tail", type=float, default=2.0)
ap.add_argument("--skip-tts", action="store_true", help="only join the clips that exist")
ap.add_argument("--no-transcribe", action="store_true", help="no word times and no pronunciation check")
ap.add_argument("--level", type=float, default=-18.5, help="speech level in dB RMS (pauses left out); 0 = leave as it is")
a = ap.parse_args()

try:
    import numpy as np, soundfile as sf
    if not a.skip_tts:
        import kokoro_onnx
except ImportError as e:
    if os.path.exists(VENV) and not os.environ.get("OZ_VENV"):
        os.execve(VENV, [VENV, os.path.abspath(__file__), *sys.argv[1:]], {**os.environ, "OZ_VENV": "1"})
    sys.exit(f"{e}: run scripts/setup.sh once (it makes the Kokoro voice environment)")

vo = os.path.join(a.project, "assets", "vo")
rows = [l.rstrip("\n").split("\t", 1) for l in open(os.path.join(vo, "script.tsv"), encoding="utf-8") if l.strip()]
wav = lambda sid: os.path.join(vo, f"{sid}.wav")
sha = lambda b: hashlib.sha1(b).hexdigest()

# ---- voice: which lines changed since the last run
memo_path = os.path.join(vo, ".voiced.json")            # id -> [hash of text+voice+speed, hash of the clip we wrote]
memo = json.load(open(memo_path)) if os.path.exists(memo_path) else {}
todo = []
for sid, text in rows:
    want = sha(f"{text}|{a.voice}|{a.speed}".encode())
    if os.path.exists(wav(sid)):
        m = memo.get(sid)
        if m is None or m[1] != sha(open(wav(sid), "rb").read()):
            print(f"keep {sid}.wav (not made by this script)", file=sys.stderr); continue
        if m[0] == want:
            continue
    todo.append((sid, text, want))
if todo and not a.skip_tts:
    home = os.path.expanduser("~/.cache/hyperframes/tts")
    model, voices = os.path.join(home, "models", "kokoro-v1.0.onnx"), os.path.join(home, "voices", "voices-v1.0.bin")
    if not (os.path.exists(model) and os.path.exists(voices)):      # first use on this machine: hyperframes downloads the model
        subprocess.run(["npx", "--yes", "hyperframes", "tts", "Hello.", "-o", os.path.join(vo, "_first.wav")], check=True,
                       env={**os.environ, "HYPERFRAMES_PYTHON": sys.executable})
        os.remove(os.path.join(vo, "_first.wav"))
    k = kokoro_onnx.Kokoro(model, voices)
    lang = "en-gb" if a.voice.startswith("b") else "en-us"
    for sid, text, want in todo:
        x, r = k.create(text, voice=a.voice, speed=a.speed, lang=lang)
        sf.write(wav(sid), x, r)
        memo[sid] = [want, sha(open(wav(sid), "rb").read())]
        json.dump(memo, open(memo_path, "w"))
        print(f"voiced {sid} ({len(x) / r:.1f} s)", file=sys.stderr, flush=True)

# ---- join
def clip(sid):
    x, r = sf.read(wav(sid), dtype="float32", always_2d=True)
    if r != RATE:                                        # a recording or another voice: resample just that clip
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", wav(sid), "-ar", str(RATE), "-ac", "1", "-f", "f32le", "-"],
                             check=True, capture_output=True).stdout
        return np.frombuffer(raw, dtype="float32")
    return x.mean(axis=1)

def limit(y, top=10 ** (-1.5 / 20), b=120):
    """Hold peaks under -1.5 dB by turning the 5 ms blocks around each peak down, smoothly (no clipping)."""
    m = -(-len(y) // b)
    peak = np.abs(np.pad(y, (0, m * b - len(y)))).reshape(m, b).max(axis=1)
    need = np.minimum(1, top / np.maximum(peak, 1e-6))
    win = np.lib.stride_tricks.sliding_window_view
    low = win(np.pad(need, 4, mode="edge"), 9).min(axis=1)                  # reach 20 ms before and after the peak
    gain = win(np.pad(low, 3, mode="edge"), 7).mean(axis=1)                 # and ease in and out of it
    return (y * np.interp(np.arange(len(y)), np.arange(m) * b + b / 2, gain)).astype("float32")

sil = lambda s: np.zeros(round(s * RATE), dtype="float32")
parts, starts, n = [sil(a.lead)], [], round(a.lead * RATE)
for i, (sid, _) in enumerate(rows):
    x = clip(sid)
    starts.append((sid, n / RATE, len(x) / RATE))
    pause = sil(a.gap if i < len(rows) - 1 else a.tail)
    parts += [x, pause]; n += len(x) + len(pause)
y = np.concatenate(parts)
if a.level:
    f = y[: len(y) // 2400 * 2400].reshape(-1, 2400)     # 0.1 s blocks; the quiet ones are pauses
    rms = np.sqrt((f ** 2).mean(axis=1)); loud = rms[rms > 0.01]
    if loud.size:
        y = limit(y * (10 ** (a.level / 20) / np.sqrt((loud ** 2).mean())))
out = os.path.join(a.project, "assets", "narration.wav")
sf.write(out, y, RATE, subtype="PCM_16")
with open(os.path.join(vo, "starts.tsv"), "w") as fh:
    fh.writelines(f"{s}\t{st:.2f}\t{d:.2f}\n" for s, st, d in starts)
print(f"narration.wav {len(y) / RATE:.2f} s, {len(rows)} scenes, {len(todo) if not a.skip_tts else 0} voiced -> assets/vo/starts.tsv", flush=True)
if a.no_transcribe:
    sys.exit()

# ---- word times (one pass over the joined file) and, from the same words, the pronunciation check
sys.path.insert(0, HERE)
from hf_helpers import Project, numbers_to_digits
tj = os.path.join(a.project, "assets", "transcript.json")
if os.path.exists(tj):
    os.remove(tj)                                        # never leave old times behind if this fails
r = subprocess.run(["npx", "--yes", "hyperframes", "transcribe", out, "--json"], capture_output=True, text=True)
if not os.path.exists(tj):
    sys.exit("word times failed: " + (r.stderr or r.stdout)[-400:])
d = json.load(open(tj)); words = d if isinstance(d, list) else d["words"]
norm = lambda t: [x for x in (Project._norm(w) for w in numbers_to_digits(re.findall(r"[\w.\-']+", t))) if x]
heard, spoken = {sid: [] for sid, _ in rows}, {sid: [] for sid, _ in rows}
for w in words:                                          # a word belongs to the scene whose clip is nearest its middle
    m = (w["start"] + w["end"]) / 2
    sid = min(starts, key=lambda s: max(s[1] - m, m - s[1] - s[2], 0))[0]
    heard[sid].append(w["text"]); spoken[sid].append(w)

def aligned(text, ws):
    """The script's own words (spelling, punctuation) on the ASR's times. Numbers above twelve
    become digits, as the ASR writes them."""
    toks = text.split(); key = lambda t: Project._norm(t)
    A, B, out = [key(t) for t in toks], [key(w["text"]) for w in ws], []
    for op, i, j, k, l in difflib.SequenceMatcher(None, A, B, autojunk=False).get_opcodes():
        if op == "equal":
            for t, w in zip(toks[i:j], ws[k:l]):
                num = any(c.isdigit() for c in w["text"]) and not any(c.isdigit() for c in t) and len(key(t)) > 1 and key(t) not in ("10", "11", "12")
                out.append({**w, "text": w["text"].rstrip(".,?!;:") + t[len(t.rstrip(".,?!;:")):] if num else t})
        elif op == "delete":                              # said but not heard: squeeze it in after the word before
            s0 = out[-1]["end"] if out else (ws[0]["start"] if ws else 0)
            s1 = ws[k]["start"] if k < len(ws) else s0 + 0.25 * (j - i)
            s1 = max(s1, s0); step = (s1 - s0) / (j - i)
            out += [{"text": t, "start": round(s0 + n * step, 2), "end": round(s0 + (n + 1) * step, 2)} for n, t in enumerate(toks[i:j])]
        elif op == "replace":
            digits = [x for w in ws[k:l] for x in [w["text"]] if any(c.isdigit() for c in x)]
            if digits and norm(" ".join(toks[i:j])) == norm(" ".join(w["text"] for w in ws[k:l])):
                last = toks[j - 1]; tail = last[len(last.rstrip(".,?!;:")):]
                out += [dict(w) for w in ws[k:l]]; out[-1]["text"] = out[-1]["text"].rstrip(".,?!;:") + tail
            else:                                         # misheard: share the time out by word length
                s0, s1 = ws[k]["start"], ws[l - 1]["end"]; n = sum(len(t) for t in toks[i:j]); at = s0
                for t in toks[i:j]:
                    d_ = (s1 - s0) * len(t) / n; out.append({"text": t, "start": round(at, 2), "end": round(at + d_, 2)}); at += d_
    return out                                            # "insert" (heard, never said): dropped

bad = 0
for sid, text in rows:
    want, got = norm(text), norm(" ".join(heard[sid]))
    diff = [(want[i:j], got[k:l]) for op, i, j, k, l in difflib.SequenceMatcher(None, want, got).get_opcodes() if op != "equal"]
    if diff:
        bad += 1
        print(f"  {sid}: " + "; ".join(f"said {' '.join(p) or '∅'!r} heard {' '.join(q) or '∅'!r}" for p, q in diff))
json.dump([{"text": w["text"], "start": w["start"], "end": w["end"]} for sid, text in rows for w in aligned(text, spoken[sid])],
          open(tj, "w"), indent=1, ensure_ascii=False)
print(f"transcript.json: {len(words)} words; {bad} scene(s) with words heard differently"
      + (" (respell real mistakes in script.tsv and run this again; ignore spelling-only differences)" if bad else ""))
