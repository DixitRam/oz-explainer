#!/usr/bin/env python3
"""Group word timestamps into caption groups.

Usage: python3 captions.py assets/transcript.json [--fix fixes.json] [--max-words 5] [--min-words 2] [--pause 0.35] > captions.json
Input: a list of {text,start,end} (or {"words":[...]}). Output: [{text,start,end}] with start = first word - 0.05,
end = min(last word + 0.1, next group start - 0.06). Breaks at punctuation, max words, or a pause; a group shorter than --min-words joins its neighbour
(sentence-end groups join the previous one). Keeps ? and ! ; trailing commas/full stops are dropped.
--fix: JSON map of spoken spellings to what the viewer should read, e.g. {"Oy-zom": "Oizom", "A-Q-I": "AQI"}
       (assets/transcript.json already has the script's own words, so only respellings need an entry).
       Keys may be several words to merge an ASR split: {"hazo sense": "HazoSense"}; a value "" drops the word.
"""
import argparse, json
ap = argparse.ArgumentParser()
ap.add_argument("transcript"); ap.add_argument("--fix"); ap.add_argument("--max-words", type=int, default=5); ap.add_argument("--pause", type=float, default=0.35); ap.add_argument("--min-words", type=int, default=2)
a = ap.parse_args()
d = json.load(open(a.transcript)); words = d if isinstance(d, list) else d["words"]
fix = json.load(open(a.fix)) if a.fix else {}
# merge multi-word fixes first (keeps the first word's start and the last word's end)
multi = sorted(((k.split(), v) for k, v in fix.items() if " " in k), key=lambda kv: -len(kv[0]))
if multi:
    merged, i = [], 0
    while i < len(words):
        for ks, v in multi:
            seg = [w["text"].strip(".,?!").lower() for w in words[i:i + len(ks)]]
            if seg == [k.lower() for k in ks]:
                tail = words[i + len(ks) - 1]["text"]; punct = tail[len(tail.rstrip(".,?!")):]
                merged.append({**words[i], "text": v + punct, "end": words[i + len(ks) - 1]["end"]}); i += len(ks); break
        else:
            merged.append(words[i]); i += 1
    words = merged
def fixed(t):                                            # "Oy-zom." finds the key "Oy-zom" and keeps its full stop
    bare = t.rstrip(".,?!;:")
    if t in fix: return fix[t]
    return fix[bare] and fix[bare] + t[len(bare):] if bare in fix else t
words = [w for w in words if fixed(w["text"]) != ""]
# ASR often stretches a word before a long silence (the last word runs to the end of the audio):
# cap every word at a plausible spoken length so its caption does not linger over the next shot
words = [{**w, "end": min(w["end"], w["start"] + 0.3 + 0.09 * len(w["text"]))} for w in words]
groups, cur = [], []
for i, w in enumerate(words):
    t = fixed(w["text"]); cur.append({**w, "text": t})
    nxt = words[i + 1] if i + 1 < len(words) else None
    if (t[-1:] in ".?!:;" or (t[-1:] == "," and len(cur) >= 3)) or len(cur) >= a.max_words or nxt is None or nxt["start"] - w["end"] > a.pause:
        groups.append(cur); cur = []
# merge orphan groups ("to", "ID", "time?") into a neighbour, staying within max_words + 1
i = 0
while i < len(groups):
    g = groups[i]
    if len(g) < a.min_words and len(groups) > 1:
        if i + 1 < len(groups) and g[-1]["text"][-1:] not in ".?!" and len(groups[i + 1]) + len(g) <= a.max_words + 1:
            groups[i + 1] = g + groups[i + 1]; groups.pop(i); continue
        if i > 0 and len(groups[i - 1]) + len(g) <= a.max_words + 1:
            groups[i - 1] += g; groups.pop(i); continue
    i += 1
for i in range(1, len(groups)):                          # a last word left alone ("... / it."): share with the group before
    p, g = groups[i - 1], groups[i]
    if len(g) < a.min_words and len(p) > 3 and p[-1]["text"][-1:] not in ".?!":
        k = (len(p) + len(g) + 1) // 2; both = p + g; groups[i - 1], groups[i] = both[:k], both[k:]
out = []
for gi, g in enumerate(groups):
    st, en = max(0.0, g[0]["start"] - 0.05), g[-1]["end"] + 0.1
    if gi + 1 < len(groups): en = min(en, groups[gi + 1][0]["start"] - 0.06)
    txt = " ".join(w["text"].rstrip(",.;:") if k == len(g) - 1 else w["text"] for k, w in enumerate(g))
    out.append({"text": txt, "start": round(st, 2), "end": round(en, 2)})
print(json.dumps(out, indent=1, ensure_ascii=False))
