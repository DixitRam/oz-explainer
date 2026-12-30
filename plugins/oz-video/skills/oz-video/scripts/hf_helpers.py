"""Helpers for a HyperFrames generator (build.py). Copy this file into the project or import it:

    import sys; sys.path.insert(0, "<skill>/scripts"); from hf_helpers import *
    P = Project(".")                    # reads assets/vo/starts.tsv and assets/transcript.json
    t = P.cue("eight")                  # absolute time (s) of the 1st spoken "eight"
    t = P.cue("eight", n=2)             # 2nd occurrence
    t = P.cue("sub-index", after=30)    # first occurrence after 30 s (robust when words repeat)
    rel = t - SCENE_START               # compositions use scene-relative time

Everything here is plain string building; keep palette/geometry in build.py.
"""
import json, os, re

class Project:
    def __init__(self, root="."):
        self.root = root
        self.starts = {}
        p = os.path.join(root, "assets", "vo", "starts.tsv")
        if os.path.exists(p):
            for line in open(p):
                k, st, d = line.split(); self.starts[k] = (float(st), float(d))
        self.words = []
        t = os.path.join(root, "assets", "transcript.json")
        if os.path.exists(t):
            d = json.load(open(t)); self.words = d if isinstance(d, list) else d["words"]

    _ONES = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve "
             "thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split())}
    _TENS = {w: 10 * (i + 2) for i, w in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split())}

    @classmethod
    def _norm(cls, w):
        """Lowercase, drop punctuation, and spell-out numbers -> digits ("twenty-four" -> "24"),
        because ASR writes "24" where the script says "twenty-four"."""
        w = w.lower().strip(".,!?;:\"'()")
        parts = re.split(r"[-\s]", w)
        if parts and all(x in cls._ONES or x in cls._TENS for x in parts):
            return str(sum(cls._ONES.get(x, 0) + cls._TENS.get(x, 0) for x in parts))
        return re.sub(r"[^a-z0-9]", "", w)

    def cue(self, phrase, n=1, after=0.0, end=False):
        """Start time of `phrase` (one or more words) in the narration; n-th match at/after `after` (0.4 s of slack, so after=scene_start(...) finds a scene's first word).
        end=True gives the end time of its last word. Raises if not found (so a re-voice that drops a
        cue word fails loudly instead of silently mistiming)."""
        target = [self._norm(x) for x in phrase.split()]   # "twenty-four" stays one token -> "24"
        ws = [self._norm(w["text"]) for w in self.words]
        mark = phrase.strip()[-1:] if phrase.strip()[-1:] in ".,?!:;" else ""
        if mark and any(ws[i:i + len(target)] == target and self.words[i + len(target) - 1]["text"].endswith(mark)
                        and self.words[i]["start"] >= after - 0.4 for i in range(len(ws) - len(target) + 1)):
            ok = lambda i: self.words[i + len(target) - 1]["text"].endswith(mark)   # cue("zero,"): the one with the comma
        else:
            ok = lambda i: True
        hits = 0
        for i in range(len(ws) - len(target) + 1):
            if ws[i:i + len(target)] == target and ok(i) and self.words[i]["start"] >= after - 0.4:   # word times are off by up to ~0.3 s
                hits += 1
                if hits == n:
                    return self.words[i + len(target) - 1]["end"] if end else self.words[i]["start"]
        raise KeyError(f"cue {phrase!r} (n={n}, after={after}) not in transcript")

    def scene_start(self, sid):
        return self.starts[sid][0]

    def end_time(self, tail=2.0):
        last = max(self.starts.values(), key=lambda v: v[0])
        return round(last[0] + last[1] + tail, 2)


def numbers_to_digits(tokens):
    """['one','hundred','forty-nine','pollutants'] -> ['149','pollutants'] (for comparing scripts with ASR)."""
    ones, tens = Project._ONES, Project._TENS
    out, cur, active = [], 0, False
    def flush():
        nonlocal cur, active
        if active: out.append(str(cur))
        cur, active = 0, False
    held_and = False                     # "two hundred and thirty-two": keep "and" only if no number follows
    for t in tokens:
        parts = [x for x in re.split(r"-", t.lower().strip(".,!?;:")) if x]
        if parts == ["and"] and active and cur % 100 == 0 and not held_and:
            held_and = True; continue
        is_num = parts and all(x in ones or x in tens or x in ("hundred", "thousand") for x in parts)
        if held_and and not is_num:
            flush(); out.append("and")
        held_and = False
        if parts and all(x in ones or x in tens or x in ("hundred", "thousand") for x in parts):
            scale = any(x in ("hundred", "thousand") for x in parts)
            v = 0 if not scale else None
            if not scale:
                v = sum(ones.get(x, 0) + tens.get(x, 0) for x in parts)
            if active and not scale and 10 <= v <= 99 and 1 <= cur <= 99 and cur % 10 != 0 or \
               active and not scale and 10 <= v <= 99 and cur in (10, 20, 30, 40, 50, 60, 70, 80, 90) and v >= 10:
                cur = cur * 100 + v              # spoken in pairs: "two thirty-two" = 232, "twenty twenty-six" = 2026
            else:
                for x in parts:
                    if x == "hundred": cur = max(cur, 1) * 100
                    elif x == "thousand": cur = max(cur, 1) * 1000
                    else: cur += ones.get(x, 0) + tens.get(x, 0)
            active = True
        else:
            flush(); out.append(t)
    flush()
    if held_and: out.append("and")
    return out


def reveal_move(sel, frm, to, at, reveal=0.01):
    """Safe 'appear then move' for elements hidden before `at`.
    Avoids GSAP immediateRender showing the FROM state at t=0: reveal with opacity 0->1, then move.
    frm/to are JS object bodies without braces, e.g. frm="x:0", to="x:400, duration:0.8, ease:'power2.inOut'"."""
    return (f'tl.fromTo("{sel}", {{opacity:0}}, {{opacity:1, duration:{reveal}}}, {at:.2f});\n'
            f'tl.fromTo("{sel}", {{{frm}}}, {{{to}, immediateRender:false}}, {at:.2f});')


def reveal(sel, at, frm="y:24", dur=0.6, ease="expo.out"):
    """Standard entrance: fromTo with explicit opacity:1 (cold-seek safe)."""
    return f'tl.fromTo("{sel}", {{opacity:0, {frm}}}, {{opacity:1, x:0, y:0, scale:1, duration:{dur}, ease:"{ease}"}}, {at:.2f});'


def scene(cid, css, body, js, w=1920, h=1080):
    """A composition file: content inside <template>, #root styled, timeline registered after tweens."""
    return f"""<template>
  <style>{css}</style>
  <div id="root" data-composition-id="{cid}" data-width="{w}" data-height="{h}">
{body}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{js}
    window.__timelines["{cid}"] = tl;
  </script>
</template>
"""


def host(cid, start, end, track, kind="graphics", z=1):
    """A scene host line for index.html (host id = composition id = timeline key)."""
    return (f'<div id="{cid}" data-composition-id="{cid}" data-composition-src="compositions/{cid}.html" '
            f'data-start="{start:.2f}" data-duration="{end - start:.2f}" data-track-index="{track}" '
            f'data-track-kind="{kind}" data-width="1920" data-height="1080" style="z-index:{z}"></div>')


def world_font_px(screen_px, min_cam_scale):
    """Size to author text at inside a camera world so it still reads `screen_px` on screen at the
    smallest camera scale used while the viewer must read it. e.g. world_font_px(28, 0.8) -> 35."""
    return int(round(screen_px / min_cam_scale + 0.49))
