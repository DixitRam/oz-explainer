"""Helpers for a TSVG generator (gen.py). Tooling, not a look: they turn GSAP-style tweens into TSVG
expressions, write XML safely, and draw the 2D-flat glyph language as TSVG shapes.

    import sys; sys.path.insert(0, "<skill>/scripts")
    from hf_helpers import Project                      # cue("word") timings, same as HyperFrames
    from tsvg_helpers import *
    P = Project("."); T0 = P.scene_start("s2")
    x = Pr(0).ft(P.cue("eight") - T0, 0.8, 0, 400, "power3.out")   # scene-relative seconds
    body = el("rect", x=x, y=300, w=200, h=120, r=12, fill=lin("#48B549", "#94CE91", 0, 300, 0, 420))
    ...
    doc = document(title, scenes_xml, overlay_xml=captions_overlay(groups), font="Montserrat",
                   font_src="fonts/Montserrat.ttf", audio_src="assets/narration.wav", bg="#EBECEE", fg="#293B4B")
    open("film.tsvg", "w").write(finalize(doc))

Eases accepted by Pr: none, power1.in/out/inOut, sine.inOut, power2.in/out/inOut, power3.in/out/inOut, expo.out, back.out(s).
Every animated value becomes one piecewise expression of scene time T (TSVG's own <anim> is fine too
for simple single moves). Or write the movement as a real GSAP timeline: document(..., gsap=JS, cues={...}).
"""
import json, os, re, shutil
from xml.sax.saxutils import quoteattr

# ---------------------------------------------------------------- eases as <fn>s (put FNS in <defs>)
FNS = """<fn id="lin" args="k">k</fn>
<fn id="p1o" args="k">1-pow(1-k,2)</fn>
<fn id="p1i" args="k">k*k</fn>
<fn id="p1io" args="k">k&lt;0.5?2*k*k:1-pow(2-2*k,2)/2</fn>
<fn id="sio" args="k">(1-cos(PI*k))/2</fn>
<fn id="p2i" args="k">k*k*k</fn>
<fn id="p2o" args="k">1-pow(1-k,3)</fn>
<fn id="p2io" args="k">k&lt;0.5?4*k*k*k:1-pow(2-2*k,3)/2</fn>
<fn id="p3i" args="k">k*k*k*k</fn>
<fn id="p3o" args="k">1-pow(1-k,4)</fn>
<fn id="p3io" args="k">k&lt;0.5?8*k*k*k*k:1-pow(2-2*k,4)/2</fn>
<fn id="eo" args="k">k&gt;=1?1:1-pow(2,-10*k)</fn>
<fn id="bo" args="k,s">1+(s+1)*pow(k-1,3)+s*pow(k-1,2)</fn>"""
EASE = {"none": "lin", "linear": "lin", "power1.out": "p1o", "power1.in": "p1i", "power1.inOut": "p1io", "sine.inOut": "sio", "power2.in": "p2i", "power2.out": "p2o",
        "power2.inOut": "p2io", "power3.in": "p3i", "power3.out": "p3o", "power3.inOut": "p3io", "expo.out": "eo"}

def f3(v):
    return ("%.3f" % v).rstrip("0").rstrip(".") if isinstance(v, (int, float)) else v

def _ease(e, k):
    if e.startswith("back.out"):
        s = float(e[9:-1]) if "(" in e else 1.70158
        return f"bo({k},{s})"
    if e not in EASE: raise ValueError(f"Pr has no ease {e!r}: use {', '.join(EASE)}, back.out(s), or GSAP")
    return f"{EASE[e]}({k})"

class Pr:
    """One animated property: a base value plus GSAP-style tweens, in scene time (seconds)."""
    def __init__(self, base, shift=0.0):
        self.base, self.segs, self.shift = base, [], shift
    def ft(self, t, d, a, b, ease="power1.out", rep=0):
        """fromTo: from a to b, starting at t for d seconds; rep>0 repeats (travelling dots)."""
        self.segs.append([t + self.shift, d, a, b, ease, rep]); return self
    def to(self, t, d, b, ease="power1.out"):
        return self.ft(t, d, None, b, ease)
    def set(self, t, b):
        return self.ft(t, 0, None, b, "none")
    def e(self):
        if not self.segs:
            return f3(self.base)
        segs = sorted(self.segs, key=lambda s: s[0]); prev = self.base
        for s in segs:
            if s[2] is None: s[2] = prev
            prev = s[3]
        acc = f3(segs[-1][3])
        for i in range(len(segs) - 1, -1, -1):
            t, d, a, b, ea, rep = segs[i]
            before = segs[i - 1][3] if i else (self.base if a is None else a)
            if i == 0: before = self.base
            if d > 0:
                k = f"fract((T-{f3(t)})/{f3(d)})" if rep else f"(T-{f3(t)})/{f3(d)}"
                mid = f"lerp({f3(a)},{f3(b)},{_ease(ea, k)})"
                acc = f"(T<{f3(t)}?{f3(before)}:(T<{f3(t + d * (rep + 1))}?{mid}:{acc}))"
            else:
                acc = f"(T<{f3(t)}?{f3(before)}:{acc})"
        return "=" + acc

class Live(Pr):
    """A Pr that never stands still: its tweens plus ambient motion layered on top, so a held frame keeps
    breathing (the AWS films move in ~75-90% of frames; a hold is never a freeze).

        y   = Live(Pr(400).ft(t, 0.6, 440, 400, "expo.out")).osc(4, 3.2, t0=t + 0.6)   # bob 4 px, 3.2 s period
        cam = Live(Pr(1.0).to(t1, 1.2, 1.4, "power3.inOut")).drift(0.01, t1 + 1.2, t2)  # slow push during a hold
        rot = Live(0).wobble(1.5, 0.6, t0=t)                                              # organic sway, 1.5 deg
    Amplitudes small: 2-6 px, 1-3 deg, 1-3% scale. Terms ease in and out over `soft` seconds inside [t0, t1)."""
    def __init__(self, base=0, shift=0.0):
        inner = base if isinstance(base, Pr) else Pr(base, shift)
        super().__init__(inner.base, inner.shift)
        self.inner, self.terms = inner, []
    def ft(self, *a, **k): self.inner.ft(*a, **k); return self
    def to(self, *a, **k): self.inner.to(*a, **k); return self
    def set(self, *a, **k): self.inner.set(*a, **k); return self
    @staticmethod
    def _env(t0, t1, soft):
        return f"clamp((T-{f3(t0)})/{f3(soft)},0,1)*clamp(({f3(t1)}-T)/{f3(soft)},0,1)"
    def osc(self, amp, period, t0=0, t1=1e5, phase=0, soft=0.5):
        """Sine sway: bobbing, breathing scale, a fill bar that pulses, a needle that trembles."""
        self.terms.append(f"{f3(amp)}*sin(2*PI*(T-{f3(t0)})/{f3(period)}+{f3(phase)})*{self._env(t0, t1, soft)}"); return self
    def wobble(self, amp, freq=0.5, t0=0, t1=1e5, seed=0, soft=0.5):
        """Smooth noise in [-amp, amp]: less mechanical than osc (particles, sparkles, hand-held feel)."""
        self.terms.append(f"{f3(amp)}*(noise((T-{f3(t0)})*{f3(freq)}+{f3(seed)})*2-1)*{self._env(t0, t1, soft)}"); return self
    def drift(self, rate, t0, t1, release=0.6):
        """Linear creep of `rate` units per second between t0 and t1 (camera push/pan during a hold). The creep
        is handed back over `release` s after t1, so the next tween lands exactly where you aimed it; start that
        tween at t1. release=None keeps the creep for good."""
        k = f"{f3(rate)}*(clamp(T,{f3(t0)},{f3(t1)})-{f3(t0)})"
        if release:
            k += f"*(1-clamp((T-{f3(t1)})/{f3(release)},0,1))"
        self.terms.append(k); return self
    def e(self):
        return "=(" + self.inner.e().lstrip("=") + ")" + "".join(f"+({x})" for x in self.terms)

def expr(v):
    """The bare expression body (no leading '=') of a number or a Pr, for composing: f"={expr(a)}*2+{expr(b)}"."""
    if not isinstance(v, Pr):
        return f3(v)
    e = v.e()
    return e[1:] if isinstance(e, str) and e.startswith("=") else str(e)

def camera(cs, cx, cy, anchor=(960, 470)):
    """Attributes for the camera <group> holding the world: the world point (cx, cy) sits at `anchor` on screen
    at scale cs (each a number or Pr/Live). Same anchor as Layout.hold, so holds and the camera agree.
        el("group", world, **camera(CS, CX, CY))"""
    s, x, y = expr(cs), expr(cx), expr(cy)
    return dict(x=f"={f3(anchor[0])}-({s})*({x})", y=f"={f3(anchor[1])}-({s})*({y})", scale=f"={s}")

def flow(t0, speed=60, on=10, gap=8, t1=1e5):
    """Marching dashes that run while a connection is alive (pass as dash=): data is always flowing."""
    return dash_phase(f"(clamp(T,{f3(t0)},{f3(t1)})*{f3(speed)})", on, gap)

def reveal(t, d=0.5, ease="power2.out"):
    """Opacity 0 -> 1 at scene time t (hidden before: no immediate-render trap in TSVG)."""
    return Pr(0).ft(t, d, 0, 1, ease)

_LAZY = []
def _V(p):
    if isinstance(p, Pr):
        _LAZY.append(p); return f"@@{len(_LAZY) - 1}@@"
    return f3(p)

def el(tag, kids=None, **a):
    """XML element; attribute names: '_' -> '-', '__' -> '.' (variants, e.g. size__portrait)."""
    attrs = "".join(f" {k.replace('__', '.').replace('_', '-')}={quoteattr(str(_V(v)))}" for k, v in a.items() if v is not None)
    return f"<{tag}{attrs}>" + "".join(kids) + f"</{tag}>" if kids else f"<{tag}{attrs}/>"

def text(x, yc, s, size, weight=400, fill="#293B4B", align="left", live=False, **a):
    """Text centred vertically on yc. x and yc are positional and may be Pr/Live (slide a label in by passing
    the Pr there, not as x=...). A leading '=' is shown literally unless live=True, which makes s an expression
    (count-ups: text(x, y, "=str(round(lerp(0,232,clamp((T-3)/0.8,0,1))))", 64, live=True))."""
    if isinstance(s, str) and s.startswith("=") and not live: s = "\\" + s
    return el("text", x=x, y=yc, text=s, size=size, weight=weight, fill=fill, align=align, **a)

DEFS = []
def lin(a, b, x1, y1, x2, y2):
    """A 2-stop linear gradient (coordinates in the drawing's space); returns its url(#id)."""
    gid = f"g{len(DEFS)}"
    DEFS.append(f'<linear id="{gid}" x1="{f3(x1)}" y1="{f3(y1)}" x2="{f3(x2)}" y2="{f3(y2)}"><stop at="0" color="{a}"/><stop at="1" color="{b}"/></linear>')
    return f"url(#{gid})"

def clip(*shapes):
    """A clip from shapes (which may be animated: wipes, floods, zoom-throughs); returns its url(#id)."""
    cid = f"c{len(DEFS)}"
    DEFS.append(f'<clip id="{cid}">' + "".join(shapes) + "</clip>")
    return f"url(#{cid})"

def dash_phase(off, on, gap):
    """Marching dashes (SVG stroke-dashoffset) as a TSVG dash expression; `off` may be an expression of T.
    A round cap shows as a blinking dot where the line starts: give a <line> cap="butt"; a <path> has no cap
    setting, so start it a few px inside the object it comes from and draw that object on top."""
    P = on + gap; f = f"(({off})%{P})"
    return f"={f}<{on}?(str({on}-{f})+' {gap} '+str({f})+' 0'):('0 '+str({P}-{f})+' {on} '+str({f}-{on}))"

def captions_overlay(groups, y=956, size=38, fill="#293B4B", halo="#EBECEE", weight=500, fade=0.1,
                     dark=(), dark_fill="#FFFFFF", dark_halo="#293B4B"):
    """Caption groups from scripts/captions.py ([{text,start,end}], video time) as <overlay> texts.
    dark = [(start, end), ...] video-time ranges on a dark ground (end card, dark shots): captions that start
    there are drawn in dark_fill with a dark_halo."""
    out = []
    for g in groups:
        st, en = g["start"], g["end"]
        on_dark = any(a <= st < b for a, b in dark)
        op = (f"=t<{st:.2f}?0:(t<{st + fade:.2f}?(t-{st:.2f})/{fade}:(t<{en - fade:.2f}?1:(t<{en:.2f}?1-(t-{en - fade:.2f})/{fade}:0)))")
        out.append(el("text", x=960, y=y, text=g["text"], size=size, weight=weight,
                      fill=dark_fill if on_dark else fill, align="center",
                      shadow=f"0 0 10 {dark_halo if on_dark else halo}", opacity=op, when=f"=t>={st:.2f}&&t<{en:.2f}"))
    return "\n".join(out)

# ---------------------------------------------------------------- 2D-flat glyphs as TSVG
def glyph_tsvg(name, cx, cy, size, grad=None, ink="#293B4B", sw=2.5, fill="#FFFFFF", glyphs=None, **group_attrs):
    """The glyph language of scripts/glyphs.py (100x100 drawings: (tag, attrs, role)) as a TSVG <group>
    centred on (cx, cy). grad = (top, bottom) colours for the body, or None for white. Extra keyword
    attributes go on the group (opacity=reveal(...), scale=Pr(...), id...)."""
    if glyphs is None:
        from glyphs import GLYPHS as glyphs
    k = size / 100.0
    body = lin(grad[0], grad[1], 0, 0, 0, 100) if grad else fill
    kids = []
    for tag, attrs, role in glyphs[name]:
        A = dict(re.findall(r'([\w-]+)="([^"]*)"', attrs))
        f = {"body": body, "fill": fill, "line": None, "ink": ink}[role]
        common = dict(fill=f, stroke=ink, sw=round(sw / k, 3))
        if tag == "rect":
            kids.append(el("rect", x=A["x"], y=A["y"], w=A["width"], h=A["height"], r=A.get("rx", 0), **common))
        elif tag == "circle":
            kids.append(el("circle", x=A["cx"], y=A["cy"], r=A["r"], **common))
        elif tag == "ellipse":
            kids.append(el("ellipse", x=A["cx"], y=A["cy"], rx=A["rx"], ry=A["ry"], **common))
        elif tag == "line":
            kids.append(el("line", x1=A["x1"], y1=A["y1"], x2=A["x2"], y2=A["y2"], stroke=ink, sw=round(sw / k, 3)))
        elif tag == "path":
            kids.append(el("path", d=A["d"], **common))
    inner = el("group", kids, scale=round(k, 4))
    return el("group", [inner], x=round(cx - size / 2, 1), y=round(cy - size / 2, 1), **group_attrs)

# ---------------------------------------------------------------- text measuring (rows, strike-throughs, padding)
_FONTS = {}
def text_w(s, size, weight=400, font="fonts/Montserrat.ttf"):
    """Rendered width in px of `s` with the film's font file (variable fonts get the weight axis)."""
    from PIL import ImageFont
    k = (font, size, weight)
    if k not in _FONTS:
        f = ImageFont.truetype(font, size)
        try: f.set_variation_by_axes([weight])
        except Exception: pass
        _FONTS[k] = f
    return _FONTS[k].getlength(s)

def row(items, cx, gap):
    """Lay pieces out left to right, centred on cx. items = [(width, make(x_left)), ...]; returns the XML list."""
    total = sum(w for w, _ in items) + gap * (len(items) - 1); x = cx - total / 2; out = []
    for w, make in items:
        out.append(make(x)); x += w + gap
    return out

def strike(x_left, yc, s, size, weight=400, color="#293B4B", font="fonts/Montserrat.ttf", **a):
    """A strike-through line exactly as wide as the text `s` drawn left-aligned at x_left, centred on yc."""
    w = text_w(s, size, weight, font)
    return el("line", x1=round(x_left, 1), y1=round(yc + size * 0.02, 1), x2=round(x_left + w, 1), y2=round(yc + size * 0.02, 1),
              stroke=color, sw=round(size * 0.07, 1), **a)

# ---------------------------------------------------------------- layout check (world boxes and camera holds)
class Layout:
    """Record the boxes you place (world px) and check them before rendering. Catches overflow (a panel
    past its window, a label wider than its sticker, a ring past its card), touching neighbours, and
    camera holds that cut something at the frame edge or put it under the captions or the logo.

        L = Layout()
        L.add("window", 2700, 1650, 1700, 900)
        L.add("panel", 3600, 1700, 760, 820, parent="window", pad=0)     # must sit inside window
        L.add("sticker", x, y, tw("TVSO26ACCESS", 28, 600) + 48, 56, parent="box", pad=8)
        L.add("input", ...); L.add("button", ..., gap_ok=())             # siblings keep >= 16 px apart
        L.add("chart", ..., when=(12.0, 31.5))         # on screen only in beats 3-4
        L.hold("s4", cx, cy, scale, show=["panel"], t=27.0)   # camera at rest: (cx, cy) world point at screen
                                                       # (960, 470), like CAMX/CAMY in the examples
        for msg in L.check(): print(msg)                 # an empty list means clean

    A hold passes when every box named in `show` (and its children) lies inside the action-safe area
    above the caption band and outside the logo corner, and every other recorded box is either inside
    that area too or wholly off-frame; nothing may be cut by the edge. A zoom onto a part (show=["panel"])
    may crop the part's parents, but the parents' other children (the list beside the panel) must then be
    inside, off-frame or hidden: fade them, or lift the part out as its own card."""
    SAFE = (96, 54, 1824, 890)        # x0, y0, x1, y1 on screen: 90% action-safe, above the caption band
    LOGO = (1560, 0, 1920, 150)

    def __init__(self, min_gap=16, anchor=(960, 470)):
        self.b, self.holds, self.min_gap, self.anchor = {}, [], min_gap, anchor

    def add(self, name, x, y, w, h, parent=None, pad=0, gap_ok=(), when=None):
        """Box at (x, y) size w×h in world px. parent: must contain it with `pad` px to spare.
        gap_ok: names of siblings it may touch or overlap on purpose (a badge on a card's corner, a chip riding
                on its column, a ruler's own tick labels, a plate resting on a bar). Boxes are single rects:
                split an L-shaped thing (a ruler plus its labels) into several boxes.
        when: (t_in, t_out) video seconds it is on screen; None = the whole film (or its parent's span).
        Boxes whose spans never meet are never compared, so beat-by-beat films need no workarounds."""
        self.b[name] = dict(r=(x, y, x + w, y + h), parent=parent, pad=pad, ok=set(gap_ok), when=when)
        return name

    def hold(self, label, cx, cy, scale, show=(), hidden=(), t=None):
        """A camera rest at video time t (boxes not on screen at t are skipped). hidden: boxes (with
        everything inside them) not visible at this hold even though their span says so."""
        self.holds.append((label, cx, cy, scale, list(show), set(hidden), t))

    def _span(self, n):
        while n:
            v = self.b[n]
            if v["when"]:
                return v["when"]
            n = v["parent"]
        return (float("-inf"), float("inf"))

    def _hidden(self, n, hidden):
        while n:
            if n in hidden:
                return True
            n = self.b[n]["parent"]
        return False

    def _kids(self, n):
        out = [n]
        for k, v in self.b.items():
            if v["parent"] in out and k not in out:
                out.append(k)
        return out

    def check(self):
        msgs, B = [], self.b
        for n, v in B.items():                                   # containment
            p = v["parent"]
            if p:
                (x0, y0, x1, y1), (X0, Y0, X1, Y1), d = v["r"], B[p]["r"], v["pad"]
                over = max(X0 + d - x0, Y0 + d - y0, x1 - (X1 - d), y1 - (Y1 - d))
                if over > 0.5:
                    msgs.append(f"overflow: {n} runs {over:.0f} px past {p} (pad {d})")
        names = list(B)
        for i, a in enumerate(names):                            # siblings touching
            for c in names[i + 1:]:
                A, C = B[a], B[c]
                if A["parent"] != C["parent"] or c in A["ok"] or a in C["ok"]:
                    continue
                (s0, s1), (u0, u1) = self._span(a), self._span(c)
                if s1 <= u0 or u1 <= s0:                     # never on screen together
                    continue
                (ax0, ay0, ax1, ay1), (cx0, cy0, cx1, cy1) = A["r"], C["r"]
                gx, gy = max(cx0 - ax1, ax0 - cx1), max(cy0 - ay1, ay0 - cy1)
                gap = max(gx, gy)
                if gap < self.min_gap:
                    msgs.append(f"{'overlap' if gap < 0 else 'too close'}: {a} and {c} ({gap:.0f} px, need {self.min_gap})")
        ax, ay = self.anchor
        S, L = self.SAFE, self.LOGO
        for label, cx, cy, s, show, hidden, t in self.holds:     # camera holds
            must = {k for n in show for k in self._kids(n)}
            up = set()                                           # ancestors of what is shown: a zoom may crop them
            for n in show:
                p = B[n]["parent"]
                while p:
                    up.add(p); p = B[p]["parent"]
            for n, v in B.items():
                if self._hidden(n, hidden) or n in up:
                    continue
                if t is not None:
                    s0, s1 = self._span(n)
                    if not s0 <= t < s1:
                        continue
                x0, y0, x1, y1 = v["r"]
                X0, Y0, X1, Y1 = ax + s * (x0 - cx), ay + s * (y0 - cy), ax + s * (x1 - cx), ay + s * (y1 - cy)
                off = X1 <= 0 or X0 >= 1920 or Y1 <= 0 or Y0 >= 1080
                inside = X0 >= S[0] and Y0 >= S[1] and X1 <= S[2] and Y1 <= S[3]
                in_logo = X1 > L[0] and Y0 < L[3] and X0 < L[2] and Y1 > L[1]
                if n in must and not inside:
                    msgs.append(f"hold {label}: {n} not inside the safe area ({X0:.0f},{Y0:.0f})-({X1:.0f},{Y1:.0f})")
                elif not off and not inside and (v["parent"] is None or v["parent"] in up):
                    msgs.append(f"hold {label}: {n} cut by the frame or in the caption band ({X0:.0f},{Y0:.0f})-({X1:.0f},{Y1:.0f}); move it fully in or fully out, or hide it")
                if not off and in_logo and n not in must and (v["parent"] is None or v["parent"] in up):
                    msgs.append(f"hold {label}: {n} reaches into the logo corner")
        return msgs

# ---------------------------------------------------------------- org logo, top-right corner
LOGO_W, LOGO_RATIO = 220, 3.387          # Oizom horizontal logo: 11520x3401
def corner_logo(until, on_light="assets/logo/oizom-horizontal-on-light.png",
                on_dark="assets/logo/oizom-horizontal-on-dark.png", dark=(), w=LOGO_W, right=96, top=54):
    """(assets_xml, overlay_xml) for the org logo in the top-right corner from t=0 until `until` (the end
    card's start; the end card shows the big logo itself). `dark` = [(start, end), ...] video-time ranges
    with dark grounds: the white version shows there. Pass assets_xml to document(extra_assets=...) and
    put overlay_xml in the overlay. Keep the corner (x > 1560, y < 150) free of content in every layout."""
    h = round(w / LOGO_RATIO, 1); x = 1920 - right - w
    dk = "||".join(f"(t>={a:.2f}&&t<{b:.2f})" for a, b in dark) or "false"
    assets = f'<asset id="logo_l" src="{on_light}"/>' + (f'<asset id="logo_d" src="{on_dark}"/>' if dark else "")
    ov = el("image", src="logo_l", x=x, y=top, w=w, h=h, fit="contain", when=f"=t<{until:.2f}&&!({dk})")
    if dark:
        ov += el("image", src="logo_d", x=x, y=top, w=w, h=h, fit="contain", when=f"=t<{until:.2f}&&({dk})")
    return assets, ov

# ---------------------------------------------------------------- the document
# the frame grid (references/components.md §1): content box x 96–1824, 12 columns of 122 px, 24 px gutters
GRID_X0, GRID_COL, GRID_GUT = 96, 122, 24
KEY_X = {"left": 96, "third1": 672, "centre": 960, "third2": 1248, "right": 1824}
TITLE_Y = 150

def col_x(i, span=1):
    """Left edge and width of `span` grid columns starting at column i (0–11): place cards and text blocks on the grid."""
    return GRID_X0 + i * (GRID_COL + GRID_GUT), span * GRID_COL + (span - 1) * GRID_GUT

def until(t, *kids):
    """Remove kids from the frame at time t (after they have faded out), so `tsvg check` and the linters stop
    counting them: el() parts with op faded to 0 are otherwise still 'on screen' for the overlap checks."""
    return el("group", list(kids), when=f"=T<{f3(t)}")

# the 2D flat parts library (references/components.md); absolute, so a film anywhere can import it
OZ_LIB = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "tsvg", "oz-flat.tsvgl")

GSAP_JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vendor", "gsap-3.15.1.js")

def document(title, scenes_xml, overlay_xml="", font="Montserrat", font_src="fonts/Montserrat.ttf",
             audio_src="assets/narration.wav", bg="#EBECEE", fg="#293B4B", accent="#3CBFC6", extra_defs="",
             extra_assets="", backdrop_xml="", imports=("oz", "c"), gsap=None, cues=None, project="."):
    """A complete TSVG document: one 1920x1080 layout, our narration as one voice-bus track from t=0,
    eases + gradients + clips in <defs>, captions in <overlay>. Pass the result to finalize().
    backdrop_xml: a whole-film camera world (drawn under every scene, timed in video time); the scenes can then
    be empty chapter shells timed from starts.tsv.
    imports: the parts libraries to import — "oz" = assets/tsvg/oz-flat.tsvgl (labels, tiles, links, cards, rows,
    stat, steps, slider, chips, legend, code, sum; references/components.md), "c" = tsvg:charts. () for none.
    gsap: JavaScript that adds tweens to `tl`, a paused GSAP timeline in video seconds (references/build-tsvg.md
    §GSAP). cues: {name: seconds}, read in the script as cue.name. project: the film's folder (GSAP is copied
    into its assets/lib/, so the film needs no internet)."""
    mode = modules = script = ""
    if gsap:
        os.makedirs(os.path.join(project, "assets", "lib"), exist_ok=True)
        shutil.copy(GSAP_JS, os.path.join(project, "assets", "lib", "gsap.js"))
        taken = {}                                        # id -> attributes that already have an expression
        for tag in re.findall(r"<[\w:]+ [^>]*\bid=[^>]*>", backdrop_xml + scenes_xml + overlay_xml):
            at_ = dict(re.findall(r'([\w-]+)="([^"]*)"', tag))
            lazy = lambda v: (m := re.fullmatch(r"@@(\d+)@@", v)) and str(_LAZY[int(m[1])].e()).startswith("=")
            own = [k for k, v in at_.items() if v.startswith("=") or lazy(v)]
            if own: taken[at_["id"]] = own
        if "]]>" in gsap: raise ValueError("the gsap script contains ']]>'")
        mode = ' mode="web"'
        modules = '\n  <modules><module name="gsap" src="assets/lib/gsap.js"/></modules>'
        script = f"""  <script><![CDATA[
const {{ gsap }} = modules.gsap, cue = {json.dumps(cues or {})}, at = (id) => scene(id).start;
const $ = (...ids) => ids.length > 1 ? ids.map((i) => shape(i)) : shape(ids[0]);
const tl = gsap.timeline({{ paused: true, defaults: {{ duration: 0.6, ease: 'expo.out' }} }});
const taken = {json.dumps(taken)};
// things that must be invisible until they enter: opacity 0 -> 1 at t, and the move from `vars` to the resting place
const enter = (ids, vars, t, o = {{}}) => {{ const s = $(...[].concat(ids)), {{ stagger = 0, ...rest }} = o;
  tl.fromTo(s, {{ opacity: 0 }}, {{ opacity: 1, duration: 0.15, ease: 'none', stagger }}, t).from(s, {{ ...vars, ...rest, stagger }}, t); }};
const count = (id, from, to, t, duration = 0.8, format = (v) => String(Math.round(v))) => {{
  const o = {{ v: from }}, s = shape(id); s.text = format(from);
  tl.to(o, {{ v: to, duration, ease: 'power2.out', onUpdate() {{ s.text = format(o.v); }} }}, t); }};
{gsap.strip()}
for (const w of tl.getChildren(true, true, false)) for (const s of w.targets()) for (const k in w.vars)
  if ((taken[s.id] || []).includes(k)) throw new Error(`"${{s.id}}".${{k}} is animated by GSAP and by an expression (Pr/Live) in the document: keep one of them, or put the shape in a group and let GSAP move the group`);
return {{ seek(t) {{ tl.seek(t, false); }} }};   // false: onUpdate runs too
  ]]></script>
"""
    imp = "".join({"oz": f'\n  <import src="{OZ_LIB}" as="oz"/>', "c": '\n  <import src="tsvg:charts" as="c"/>'}[k] for k in imports)
    esc = title.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<tsvg version="0.15"{mode} title="{esc}" font="{font}">{imp}{modules}
  <layouts><layout id="landscape" w="1920" h="1080"/></layouts>
  <options><option id="lang" default="en"><choice id="en" label="English"/></option></options>
  <themes><theme id="brand" bg="{bg}" fg="{fg}" accent="{accent}"/></themes>
  <defs>
{FNS}
{chr(10).join(DEFS)}
{extra_defs}
  </defs>
  <assets><font family="{font}" src="{font_src}"/><asset id="vo" src="{audio_src}"/>{extra_assets}</assets>
  <music src="vo" bus="voice" loop="0" vol="1"/>
{f"<backdrop>{chr(10)}{backdrop_xml}{chr(10)}</backdrop>" if backdrop_xml else ""}
  <timeline in="none">
{scenes_xml}
  </timeline>
  <overlay>
{overlay_xml}
  </overlay>
{script}</tsvg>
"""

def finalize(doc):
    """Serialise every Pr at the end, so tweens added after an element was built still count."""
    esc = lambda s: s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
    return re.sub(r"@@(\d+)@@", lambda m: esc(_LAZY[int(m[1])].e()), doc)
