#!/usr/bin/env python3
"""TSVG port of films/4-2d-flat (HyperFrames + GSAP). Writes aqi-2d-flat.tsvg.
Geometry, colours and timings are copied from ../4-2d-flat/build.py. GSAP eases are
reproduced exactly as <fn>s; every animated value is a piecewise expression of T."""
import json, math, os
from xml.sax.saxutils import quoteattr, escape
from PIL import ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "..", "4-2d-flat")
FONT = os.path.join(ROOT, "fonts", "Inter.ttf")

T_POLL, T_PANEL, T_CYL, T_GAUGE, T_OUTRO, T_END = 8.30, 16.33, 42.90, 49.50, 55.35, 61.46
GROUND, INK, INK2, CARD = "#FBF7EA", "#232F3E", "#6B7785", "#FFFDF6"
G_MON = ("#56C7F4", "#2FE39A")
G_PAL = [("#5BC8F5", "#A9B4FA"), ("#2FE39A", "#A8F0C8"), ("#FFB35C", "#F784B5"), ("#B9A7F5", "#F5A9D8")]
CAT = [("Good", "0–50", "#2E9E5B", "#7BD39A"), ("Satisfactory", "51–100", "#92C83E", "#C9E98C"),
       ("Moderately polluted", "101–200", "#F2C200", "#FFE27A"), ("Poor", "201–300", "#F08A00", "#FFC07A"),
       ("Very poor", "301–400", "#E53935", "#F79A97"), ("Severe", "401–500", "#9E1B1B", "#D96A6A")]
YEL, LGR = ("#FFE27A", "#F2B800"), ("#D3F09A", "#8CC63F")
LH = 1.21  # Inter "normal" line height

# ---------------------------------------------------------------- text metrics
_fc = {}
def tw(s, size, weight=400, ls=0.0):
    k = (size, weight)
    if k not in _fc:
        f = ImageFont.truetype(FONT, size); f.set_variation_by_axes([min(32, max(14, size)), weight]); _fc[k] = f
    return _fc[k].getlength(s) + ls * len(s)
def wrap(s, size, weight, maxw):
    out, cur = [], ""
    for w in s.split(" "):
        t = (cur + " " + w).strip()
        if cur and tw(t, size, weight) > maxw: out.append(cur); cur = w
        else: cur = t
    return out + [cur]

# ---------------------------------------------------------------- GSAP tweens -> expressions
EASE = {"none": "lin", "power1.out": "p1o", "power2.in": "p2i", "power2.out": "p2o", "power2.inOut": "p2io",
        "power3.in": "p3i", "power3.out": "p3o", "power3.inOut": "p3io", "expo.out": "eo"}
def f3(v): return ("%.3f" % v).rstrip("0").rstrip(".") if isinstance(v, (int, float)) else v
def ease_call(e, k):
    if e.startswith("back.out"):
        s = float(e[9:-1]) if "(" in e else 1.70158
        return f"bo({k},{s})"
    return f"{EASE[e]}({k})"

class Pr:
    """One animated property: base value + GSAP-style tweens in scene time."""
    def __init__(self, base, shift=0.0): self.base, self.segs, self.shift = base, [], shift
    def ft(self, t, d, a, b, ease="power1.out", rep=0): self.segs.append([t + self.shift, d, a, b, ease, rep]); return self
    def to(self, t, d, b, ease="power1.out"): return self.ft(t, d, None, b, ease)
    def set(self, t, b): return self.ft(t, 0, None, b, "none")
    def e(self):
        if not self.segs: return f3(self.base)
        segs = sorted(self.segs, key=lambda s: s[0]); prev = self.base
        for s in segs:
            if s[2] is None: s[2] = prev
            prev = s[3]
        acc = f3(segs[-1][3])
        for i in range(len(segs) - 1, -1, -1):
            t, d, a, b, ea, rep = segs[i]
            before = segs[i - 1][3] if i else a
            if d > 0:
                k = f"fract((T-{f3(t)})/{f3(d)})" if rep else f"(T-{f3(t)})/{f3(d)}"
                mid = f"lerp({f3(a)},{f3(b)},{ease_call(ea, k)})"
                acc = f"(T<{f3(t)}?{f3(before)}:(T<{f3(t + d * (rep + 1))}?{mid}:{acc}))"
            else:
                acc = f"(T<{f3(t)}?{f3(before)}:{acc})"
        return "=" + acc

LAZY = []
def V(p):
    """Pr values are serialised at the end, so tweens added after an element is built still count."""
    if isinstance(p, Pr): LAZY.append(p); return f"@@{len(LAZY)-1}@@"
    return f3(p)

# ---------------------------------------------------------------- XML helpers
def el(tag, kids=None, **a):
    attrs = "".join(f" {k.replace('__', '.').replace('_', '-') if k not in ('ls',) else k}={quoteattr(str(V(v)))}" for k, v in a.items() if v is not None)
    if kids:
        return f"<{tag}{attrs}>" + "".join(kids) + f"</{tag}>"
    return f"<{tag}{attrs}/>"

DEFS = []
_gid = [0]
def lin(a, b, x1, y1, x2, y2):
    _gid[0] += 1; gid = f"g{_gid[0]}"
    DEFS.append(f'<linear id="{gid}" x1="{f3(x1)}" y1="{f3(y1)}" x2="{f3(x2)}" y2="{f3(y2)}"><stop at="0" color="{a}"/><stop at="1" color="{b}"/></linear>')
    return f"url(#{gid})"
_cid = [0]
def clip(*shapes):
    _cid[0] += 1; cid = f"c{_cid[0]}"
    DEFS.append(f'<clip id="{cid}">' + "".join(shapes) + "</clip>")
    return f"url(#{cid})"

def text(x, yc, s, size, weight=400, fill=INK, align="left", raw=False, **a):
    if s.startswith("=") and not raw: s = "\\" + s
    return el("text", x=x, y=yc, text=s, size=size, weight=weight, fill=fill, align=align, **a)
def kick_name(cx, top, kick, name, align="center"):
    return [text(cx, top + 28 * LH / 2, kick, 28, fill=INK2, align=align), text(cx, top + 28 * LH + 34 * LH / 2, name, 34, align=align)]

def dash_phase(off, on, gap):
    """SVG stroke-dashoffset as a TSVG dash pattern (rotated pattern, period on+gap)."""
    P = on + gap
    f = f"(({off})%{P})"
    return (f"={f}<{on}?(str({on}-{f})+' {gap} '+str({f})+' 0'):('0 '+str({P}-{f})+' {on} '+str({f}-{on}))")

def corners(x, y, w, h, L=24, sw=3):
    d = (f"M{x},{y+L} V{y} H{x+L} M{x+w-L},{y} H{x+w} V{y+L} "
         f"M{x+w},{y+h-L} V{y+h} H{x+w-L} M{x+L},{y+h} H{x} V{y+h-L}")
    return el("path", d=d, stroke=INK, sw=sw, cap="round")

def cylinder(cx, base, w, h, ga, gb, ta, tb, sw=2.5):
    ry = w * 0.17; x0, x1, top = cx - w / 2, cx + w / 2, base - h
    return [el("path", d=f"M{f3(x0)},{f3(top)} V{f3(base)} A{f3(w/2)},{f3(ry)} 0 0 0 {f3(x1)},{f3(base)} V{f3(top)}",
               fill=lin(ga, gb, 0, top, 0, base + ry), stroke=INK, sw=sw),
            el("ellipse", x=cx, y=top, rx=w / 2, ry=ry, fill=lin(ta, tb, 0, top - ry, 0, top + ry), stroke=INK, sw=sw)]

def disc(cx, cy, rx, ga, gb):
    R = rx + 26
    return [el("ellipse", x=cx, y=cy, rx=R, ry=R * 0.3, fill=lin(ga, gb, cx - R, 0, cx + R, 0), opacity=0.55),
            el("ellipse", x=cx, y=cy, rx=rx, ry=rx * 0.3, fill="#FFFFFF", stroke=INK, sw=2),
            el("ellipse", x=cx, y=cy, rx=rx * 0.78, ry=rx * 0.78 * 0.3, stroke=INK, sw=1.5)]

def circ_path(cx, cy, r):
    return f"M{cx+r},{cy} A{r},{r} 0 1 1 {cx-r},{cy} A{r},{r} 0 1 1 {cx+r},{cy}"

# ---------------------------------------------------------------- shared: skyline, monitor, phone
MON = (720, 505)
def skyline(animate, sh=0.0):
    """draw-on: GSAP strokeDasharray/offset 1400 -> 0, power2.out, 1.4 s, stagger 0.04 from 0.5."""
    g, k_draw, k_win = [], [0], [0]
    def draw_attrs(L):
        if not animate: return {}
        t0 = 0.5 + 0.04 * k_draw[0]; k_draw[0] += 1
        return dict(draw=f"=min(1,1400*p2o(clamp((T-{f3(t0)})/1.4,0,1))/{f3(L)})", opacity=f"=T>{f3(t0)}?1:0")
    g.append(el("path", d="M150,770 H1170", stroke=INK, sw=2.5, **draw_attrs(1020)))
    blds = [(190, 560, 120), (330, 470, 110), (460, 600, 90), (900, 520, 120), (1040, 610, 100)]
    wins = []
    for (x, top, w) in blds:
        g.append(el("path", d=f"M{x},770 V{top} H{x+w} V770", stroke=INK, sw=2, **draw_attrs(2 * (770 - top) + w)))
        for r in range(int((770 - top - 40) // 46)):
            for c in range(int((w - 24) // 30)):
                op = None
                if animate:
                    op = Pr(0).ft(1.1 + 0.01 * k_win[0], 0.2, 0, 1); k_win[0] += 1
                g.append(el("rect", x=x + 16 + c * 30, y=top + 24 + r * 46, w=14, h=22, stroke=INK, sw=1.5, opacity=op))
    for tx in (610, 820, 1150):
        g.append(el("path", d=f"M{tx},770 V725", stroke=INK, sw=2, **draw_attrs(45)))
        g.append(el("path", d=circ_path(tx, 705, 24), stroke=INK, sw=2, **draw_attrs(2 * math.pi * 24)))
    return g

def monitor(vent_op=None):
    cx, cy = MON
    g = disc(cx, 770, 90, "#B6F5CF", "#D8F3FF")
    g.append(el("line", x1=cx, y1=770, x2=cx, y2=585, stroke=INK, sw=5))
    g += cylinder(cx, 585, 130, 150, *G_MON, "#BDEBFB", "#9FF3CB")
    g += [el("line", x1=cx - 40 + k * 20, y1=500, x2=cx - 40 + k * 20, y2=560, stroke=INK, sw=1.5, opacity=vent_op or 0.6) for k in range(5)]
    g.append(el("circle", x=cx + 46, y=470, r=6, fill="#FFFFFF", stroke=INK, sw=1.5))
    return g

OX, OY = 1263, 173  # phone padding-box origin (left 1260 / top 170 + 3 px border)
def pill():
    w = tw("Moderately polluted", 28) + 44; h = 28 * LH + 22
    x, y = OX + 28, OY + 318
    return el("group", [el("rect", x=-w / 2 + 1, y=-h / 2 + 1, w=w - 2, h=h - 2, r=26, fill=lin(*YEL, -w / 2, 0, w / 2, 0), stroke=INK, sw=2),
                        text(0, 0, "Moderately polluted", 28, align="center")], x=x + w / 2, y=y + h / 2)

def phone(final=False, op=None, gx=None, scale_pill=None):
    k = [el("rect", x=1261.5, y=171.5, w=357, h=717, r=50.5, fill=CARD, stroke=INK, sw=3),
         el("rect", x=OX + 131, y=OY + 19, w=98, h=10, r=5, stroke=INK, sw=2),
         text(OX + 28, OY + 60 + 17, "Air quality · now", 28, fill=INK2),
         text(OX + 28, OY + 90 + 30 * LH / 2, "AQI (India)", 30)]
    roll = ["149"] if final else ["087", "112", "135", "149"]
    ry = Pr(0) if final else Pr(0).ft(2.2, 0.75, 0, -450, "power3.out")
    k.append(el("group", [el("group", [text(OX + 22, OY + 136 + 85 + 150 * i, s, 150, 700, ls=-3) for i, s in enumerate(roll)], y=ry)],
                clip=clip(el("rect", x=OX + 22, y=OY + 136, w=310, h=160))))
    p = pill()
    if scale_pill is not None: p = p.replace("<group ", f"<group scale={quoteattr(scale_pill.e())} opacity={quoteattr(Pr(0).ft(2.95, 0.4, 0, 1, 'back.out(1.6)').e())} ", 1)
    k.append(p)
    if final:
        segs = []
        for j, c in enumerate(CAT):
            segs.append(el("circle", x=OX + 6 + 160, y=OY + 480 + 100, r=70, arc=1, **{"from": -90 + 30 * j}, to=-90 + 30 * (j + 1), stroke=c[2], sw=18, cap="butt"))
        na = math.radians(180 - 74.6); mx, my = OX + 166, OY + 580
        segs.append(el("line", x1=mx, y1=my, x2=mx + 58 * math.cos(na), y2=my - 58 * math.sin(na), stroke=INK, sw=4))
        segs.append(el("circle", x=mx, y=my, r=7, fill=INK))
        k += [text(OX + 28, OY + 384 + 17, "Prominent pollutant", 28, fill=INK2),
              text(OX + 28, OY + 414 + 32 * LH / 2, "PM2.5 · 149", 32),
              el("group", segs, opacity=Pr(0, 5.85).ft(1.0, 0.2, 0, 1))]
    else:
        lines = wrap("Example reading · illustrative", 28, 400, 280)
        k.append(text(OX + 28, OY + 400 + len(lines) * 28 * 1.35 / 2, "\n".join(lines), 28, fill=INK2, lh=1.35))
    return el("group", k, x=gx, opacity=op)

def tile(i, lab, pal, x, y, **a):
    a_, b_ = pal
    return el("group", [el("rect", x=-73.75, y=-73.75, w=147.5, h=147.5, r=22.75, fill=lin(a_, b_, -75, -75, 75, 75), stroke=INK, sw=2.5),
                        el("circle", x=2.5, y=2.5, r=51, fill="#FFFFFF", stroke=INK, sw=2),
                        text(2.5, 2.5, lab, 32, 600, align="center")], x=x, y=y, **a)

# ================================================================ hook (0 – 8.3)
def hook():
    cx, cy = MON; s0 = 2.2
    wx = Pr(960 - s0 * cx).ft(0, 1.7, 960 - s0 * cx, 0, "power2.inOut").to(7.45, 0.85, 960 - 20 * cx, "power3.in")
    wy = Pr(540 - s0 * cy).ft(0, 1.7, 540 - s0 * cy, 0, "power2.inOut").to(7.45, 0.85, 540 - 20 * (cy + 20), "power3.in")
    ws = Pr(s0).ft(0, 1.7, s0, 1, "power2.inOut").to(7.45, 0.85, 20, "power3.in")
    vent = Pr(0.6).to(7.3, 0.3, 0)
    out = lambda p: p.to(7.3, 0.3, 0, "power2.in")
    lab = el("group", kick_name(0, 800, "Air quality", "Monitoring station"), x=cx,
             y=Pr(10).ft(1.4, 0.5, 10, 0, "expo.out"), opacity=out(Pr(0).ft(1.4, 0.5, 0, 1, "expo.out")))
    tag = el("group", [corners(-120, -46, 240, 92, 18, 3), text(0, -46 + 8 + 17, "PM2.5 measured", 28, fill=INK2, align="center"),
                       text(0, -46 + 8 + 34 + 20.6, "75 µg/m³", 34, 600, align="center", ls=-0.68)],
             x=cx + 110 + 120, y=cy - 120 + 46, scale=Pr(0.9).ft(4.96, 0.45, 0.9, 1, "expo.out"),
             opacity=out(Pr(0).ft(4.96, 0.45, 0, 1, "expo.out")))
    world = el("group", skyline(True) + monitor(vent) + [lab, tag], x=wx, y=wy, scale=ws)
    x1, x2, ly = cx + 365, 1255, cy - 78
    link = el("line", x1=x1, y1=ly, x2=x2, y2=ly, stroke=INK, sw=2.5, cap="butt",
              dash=dash_phase(Pr(420).ft(5.15, 0.45, 420, 0, "power2.out").e()[1:], 8, 8),
              opacity=out(Pr(0).set(5.15, 1)))
    dot = el("circle", x=Pr(x1).ft(5.3, 1.0, x1, x2, "none", rep=1), y=ly, r=7, fill=G_MON[1], stroke=INK, sw=2,
             opacity=out(Pr(0).set(5.3, 1)))
    nx = (x1 + x2) // 2
    neq = el("group", [el("circle", x=0, y=0, r=36.75, fill=CARD, stroke=INK, sw=2.5), text(0, 0, "≠", 48, fill="#E5484D", align="center")],
             x=nx, y=ly, scale=Pr(0.5).ft(5.68, 0.4, 0.5, 1, "back.out(2)"), opacity=out(Pr(0).ft(5.68, 0.4, 0, 1, "back.out(2)")))
    ph = phone(op=Pr(0).ft(1.2, 0.8, 0, 1, "expo.out").to(7.3, 0.5, 0, "power3.in"),
               gx=Pr(80).ft(1.2, 0.8, 80, 0, "expo.out").to(7.3, 0.5, 700, "power3.in"), scale_pill=Pr(0.85).ft(2.95, 0.4, 0.85, 1, "back.out(1.6)"))
    return el("scene", [world, link, dot, neq, ph], id="hook", dur=T_POLL, chapter="Phone vs monitor")

# ================================================================ pollutants (8.3 – 16.33)
POLL = [("PM2.5", 24), ("PM10", 24), ("NO₂", 24), ("SO₂", 24), ("CO", 8), ("O₃", 8), ("NH₃", 24), ("Pb", 24)]
TX = [960 + (i - 3.5) * 200 for i in range(8)]
TY, HUB = 560, (960, 290)
COLX, COLY, COLS = 340, [345, 530, 715], 0.8

def pollutants():
    L = lambda g: round(g - T_POLL, 2)
    hx, hy = HUB
    k = []
    # flood (zoom-through continuation) shrinks into the hub: clip-path inset -> rounded rect
    e = lambda a, b: Pr(a).ft(0, 0.75, a, b, "power3.inOut").e()
    fc = clip(el("rect", x=e(0, hx - 110), y=e(0, hy - 110), w=e(1920, 220), h=e(1080, 220), r=e(0, 110)))
    k.append(el("rect", x=0, y=0, w=1920, h=1080, fill=lin("#46D0DA", "#36DEAA", 0, 0, 0, 1080), clip=fc, opacity=Pr(1).set(0.88, 0)))
    fade = lambda p: p.to(L(15.5), 0.3, 0, "power2.in")
    k.append(el("group", kick_name(hx + 130, hy - 34, "One station", "Monitor", "left"),
                x=Pr(-10).ft(0.6, 0.5, -10, 0, "expo.out"), opacity=fade(Pr(0).ft(0.6, 0.5, 0, 1, "expo.out"))))
    for i, x in enumerate(TX):
        k.append(el("line", x1=hx, y1=hy + 112, x2=x, y2=TY - 82, stroke=INK, sw=2, cap="butt",
                    dash=dash_phase(Pr(300).ft(L(10.0 + 0.04 * i), 0.5, 300, 0, "power2.out").e()[1:], 7, 8),
                    opacity=fade(Pr(0).ft(L(10.0 + 0.04 * i), 0.5, 0, 1, "power2.out"))))
    for i, x in enumerate(TX):
        t = L(10.3 + 0.07 * i)
        k.append(el("circle", x=Pr(hx).ft(t, 1.1, hx, x, "none", rep=3), y=Pr(hy + 112).ft(t, 1.1, hy + 112, TY - 82, "none", rep=3),
                    r=6, fill=G_PAL[i % 4][0], stroke=INK, sw=1.5, opacity=fade(Pr(0).set(t, 1))))
    # tiles
    for i, (lab, h) in enumerate(POLL):
        x = TX[i]
        px = Pr(1800 + i * 30).ft(L(9.36 + 0.05 * i), 0.8, 1800 + i * 30, 0, "expo.out")
        py, ps = Pr(0), Pr(1)
        if i >= 3: px.to(L(15.5 + 0.03 * (i - 3)), 0.6, -1500, "power3.in")
        else:
            t = L(15.55 + 0.04 * i)
            px.to(t, 0.7, COLX - x, "power3.inOut"); py.to(t, 0.7, COLY[i] - TY, "power3.inOut"); ps.to(t, 0.7, COLS, "power3.inOut")
        k.append(el("group", [tile(i, lab, G_PAL[i % 4], 0, 0)], x="=" + f"{f3(x)}+" + px.e()[1:] if px.segs else x,
                    y="=" + f"{TY}+" + py.e()[1:] if py.segs else TY, scale=ps))
    # averaging-window sliders
    kk = 0
    for i, (lab, h) in enumerate(POLL):
        x = TX[i]
        if h == 24: t = L(11.68 + 0.06 * kk); kk += 1; full, dur, lt = 1, 0.7, 0.35
        else: t = L({5: 13.04, 4: 13.84}[i]); full, dur, lt = 0.333, 0.6, 0.3
        fw = Pr(0).ft(t + 0.1, dur, 0, 140 * full, "power2.inOut")
        knob = Pr(0).ft(t + 0.1, dur, 0, 136 if h == 24 else 45, "power2.inOut")
        cl = clip(el("rect", x=x - 68, y=670, w=136, h=10, r=5))
        k.append(el("group", [el("rect", x=x - 69, y=669, w=138, h=12, r=6, fill="#FFFFFF"),
                              el("rect", x=x - 68, y=670, w=fw, h=10, fill=lin(*G_PAL[i % 4], x - 68, 0, x + 72, 0), clip=cl),
                              el("rect", x=x - 69, y=669, w=138, h=12, r=6, stroke=INK, sw=2),
                              el("circle", x=f"={f3(x - 68)}+" + knob.e()[1:], y=675, r=11.75, fill="#FFFFFF", stroke=INK, sw=2.5)],
                    opacity=fade(Pr(0).ft(t, 0.2, 0, 1))))
        k.append(text(x, 700 + 17, f"{h} h avg", 28, align="center", opacity=fade(Pr(0).ft(t + lt, 0.25, 0, 1))))
    # hub (drawn last, over the connectors' start)
    hub = [el("circle", x=hx, y=hy, r=108.75, fill=lin(*G_MON, 0, hy - 110, 0, hy + 110), stroke=INK, sw=2.5)]
    hub += cylinder(912.5 + 50, 226.5 + 120, 84, 90, "#FFFFFF", "#E8FFF4", "#FFFFFF", "#FFFFFF", sw=2)
    k.insert(1, el("group", hub, opacity=fade(Pr(0).ft(0.72, 0.15, 0, 1))))
    return el("scene", k, id="poll", dur=round(T_PANEL - T_POLL, 2), chapter="Eight pollutants")

# ================================================================ panel (16.33 – 42.9)
PX0, PW = 560, 182
R1, R2, TH = 392, 652, 24
SETS = {"pm25": ("PM2.5 concentration · µg/m³ · 24-h average", ["0", "30", "60", "90", "120", "250"]),
        "pm10": ("PM10 concentration · µg/m³ · 24-h average", ["0", "50", "100", "250", "350", "430"]),
        "no2": ("NO₂ concentration · µg/m³ · 24-h average", ["0", "40", "80", "180", "280", "400"])}
IDX = ["0", "50", "100", "200", "300", "400", "500"]
def bx(band, frac): return PX0 + band * PW + frac * PW
XS = {"pm25": bx(2, 14 / 29), "pm10": bx(2, 39 / 149), "no2": bx(1, 4 / 39)}
XB = {"pm25": bx(2, 48 / 99), "pm10": bx(2, 26 / 99), "no2": bx(1, 5 / 49)}
BANDS = {"pm25": (2, "61–90", "101–200"), "pm10": (2, "101–250", "101–200"), "no2": (1, "41–80", "51–100")}
CHIP = [("149", YEL), ("127", YEL), ("56", LGR)]
CYLX = [760, 960, 1160]
CYL_BASE, CYL_PX, CYL_W, CYL_LY, CYL_TS = 790, 2.1, 150, 892, 0.7
VALS = [149, 127, 56]

def chip(x, y, v, g, **a):
    return el("group", [el("rect", x=-47, y=-25, w=94, h=50, r=25, fill=lin(*g, -48, 0, 48, 0), stroke=INK, sw=2),
                        text(0, 0, v, 32, 700, align="center")], x=x, y=y, **a)

def panel():
    L = lambda g: round(g - T_PANEL, 2)
    k = []
    body_fade = lambda p: p.to(L(42.35), 0.35, 0, "power2.in")
    k.append(text(192, 112 + 17, "Breakpoints: CPCB National Air Quality Index (2014) · readings are illustrative · bands drawn equal width",
                  28, fill=INK2, opacity=Pr(0).ft(0.6, 0.4, 0, 1)))
    # card: fill fades in while the stroke draws on (dasharray 4600)
    x, y, w, h, r = 220, 168, 1500, 712, 28
    per = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * math.pi * r
    cd = (f"M{x+r},{y} H{x+w-r} A{r},{r} 0 0 1 {x+w},{y+r} V{y+h-r} A{r},{r} 0 0 1 {x+w-r},{y+h} H{x+r} "
          f"A{r},{r} 0 0 1 {x},{y+h-r} V{y+r} A{r},{r} 0 0 1 {x+r},{y}")
    card_op = body_fade(Pr(1))
    k.append(el("rect", x=x, y=y, w=w, h=h, r=r, fill=CARD, opacity=f"={Pr(0).ft(0, 0.9, 0, 1, 'power2.inOut').e()[1:]}*{card_op.e()[1:]}"))
    k.append(el("path", d=cd, stroke=INK, sw=2.5, draw=f"=min(1,4600*p2io(clamp(T/0.9,0,1))/{f3(per)})", opacity=card_op))
    k.append(el("line", x1=525, y1=200, x2=525, y2=850, stroke=INK, sw=1.5, cap="butt", dash="6 8",
                opacity=body_fade(Pr(0).ft(0.5, 0.3, 0, 1))))
    # tiles
    tw_ = [Pr(1), Pr(1).to(L(16.64), 0.3, 0.35), Pr(1).to(L(16.64), 0.3, 0.35)]
    tw_[0].to(L(34.56), 0.3, 0.35); tw_[1].to(L(34.56), 0.3, 1).to(L(36.96), 0.3, 0.35); tw_[2].to(L(36.96), 0.3, 1)
    for p in tw_: p.to(L(39.6), 0.3, 1)
    tiles = []
    for i in range(3):
        t = L(42.3 + 0.04 * i)
        px = Pr(COLX).to(t, 0.6, CYLX[i], "power3.inOut"); py = Pr(COLY[i]).to(t, 0.6, CYL_LY, "power3.inOut")
        tiles.append(el("group", [tile(i, POLL[i][0], G_PAL[i], px, py, scale=Pr(COLS).to(t, 0.6, CYL_TS, "power3.inOut"))], opacity=tw_[i]))
    k += tiles
    # ---- body
    b = []
    tt = {}
    for key, (title, labs) in SETS.items():
        tt[key] = (Pr(0), Pr(-12))
        b.append(el("group", [text(PX0, R1 - 120 + 30 * LH / 2, title, 30)], x=tt[key][1], opacity=tt[key][0]))
    lab_op = {key: [Pr(0) for _ in range(6)] for key in SETS}
    for key, (title, labs) in SETS.items():
        for jx, lab in enumerate(labs):
            b.append(text(PX0 + jx * PW, R1 + 50 + 17, lab, 28, fill=INK2, align="center", opacity=lab_op[key][jx]))
    idx_t = (Pr(0).ft(L(24.9), 0.5, 0, 1, "expo.out"), Pr(-12).ft(L(24.9), 0.5, -12, 0, "expo.out"))
    b.append(el("group", [text(PX0, R2 - 80 + 30 * LH / 2, "Sub-index", 30)], x=idx_t[1], opacity=idx_t[0]))
    for jx, lab in enumerate(IDX):
        b.append(text(PX0 + jx * PW, R2 + 50 + 17, lab, 28, fill=INK2, align="center", opacity=Pr(0).ft(L(25.3) + 0.04 * jx, 0.3, 0, 0.35)))
    for jx in range(6):
        t = L(16.9) + 0.05 * jx
        b.append(el("rect", x=f"={f3(PX0 + jx * PW + 3)}+" + Pr(60).ft(t, 0.6, 60, 0, "expo.out").e()[1:], y=R1, w=PW - 6, h=TH, r=TH / 2,
                    fill="#FFFFFF", stroke=INK, sw=2, opacity=Pr(0).ft(t, 0.6, 0, 1, "expo.out")))
    for jx in range(6):
        t = L(25.0) + 0.05 * jx; x0 = PX0 + jx * PW + 3
        b.append(el("group", [el("rect", x=x0, y=R2, w=PW - 6, h=TH, r=TH / 2, fill=lin(CAT[jx][3], CAT[jx][2], x0, 0, x0 + PW - 6, 0), stroke=INK, sw=2)],
                    x=Pr(60).ft(t, 0.6, 60, 0, "expo.out"), opacity=Pr(0).ft(t, 0.6, 0, 1, "expo.out")))
    r_op = {key: (Pr(0), Pr(0)) for key in SETS}
    for key, (band, r1, r2) in BANDS.items():
        cx = PX0 + band * PW + PW / 2
        b.append(text(cx, R1 + 50 + 17, r1, 28, 600, align="center", opacity=r_op[key][0]))
        b.append(text(cx, R2 + 50 + 17, r2, 28, 600, align="center", opacity=r_op[key][1]))
    bw, bh = PW + 20, TH + 26
    brx = Pr(0)
    br1 = (Pr(0).ft(L(22.72), 0.4, 0, 1, "expo.out"), Pr(1.15).ft(L(22.72), 0.4, 1.15, 1, "expo.out"))
    br2 = (Pr(0).ft(L(25.76), 0.4, 0, 1, "expo.out"), Pr(1.15).ft(L(25.76), 0.4, 1.15, 1, "expo.out"))
    bcx = PX0 + 2 * PW - 10 + bw / 2
    xa, xb_ = PX0 + 2 * PW, PX0 + 3 * PW
    map_op = Pr(0).ft(L(26.0), 0.4, 0, 1)
    kl_op, kl_off, kl_x = Pr(0).set(L(28.3), 1), Pr(260).ft(L(28.3), 0.8, 260, 0, "power2.inOut"), Pr(0)
    kd_y = Pr(0).ft(L(28.5), 1.0, 0, R2 - R1 - TH - 12, "none", rep=2)
    kd_op = Pr(0).set(L(28.5), 1).to(L(32.85), 0.2, 0).to(L(33.5), 0.01, 0)
    pct = (Pr(0).ft(L(28.64), 0.4, 0, 1, "expo.out").to(L(32.85), 0.2, 0), Pr(-10).ft(L(28.64), 0.4, -10, 0, "expo.out"))
    k1x, k1op = Pr(0).ft(L(18.2), 0.9, 0, XS["pm25"] - PX0, "power3.inOut"), Pr(0).set(L(18.2), 1)
    kv_op, kv_y, kv_x = Pr(0).ft(L(18.64), 0.35, 0, 1, "expo.out"), Pr(8).ft(L(18.64), 0.35, 8, 0, "expo.out"), Pr(0)
    kv_txt = []
    k2op, k2s, k2x = Pr(0).ft(L(30.9), 0.45, 0, 1, "back.out(1.8)"), Pr(0.4).ft(L(30.9), 0.45, 0.4, 1, "back.out(1.8)"), Pr(0)
    chips = [[Pr(0), Pr(0), Pr(0), Pr(1)] for _ in range(3)]  # opacity, dx, dy, scale
    chips[0][0].ft(L(32.0), 0.45, 0, 1, "expo.out"); chips[0][2].ft(L(32.0), 0.45, -14, 0, "expo.out")
    def fly(i, at, key):
        x0, y0 = XB[key] - 48, R2 + 100
        chips[i][1].to(L(at), 0.65, COLX + 68 - x0, "power3.inOut"); chips[i][2].to(L(at), 0.65, COLY[i] - 26 - y0, "power3.inOut")
    fly(0, 32.85, "pm25")
    # pm25 sequence
    tt["pm25"][0].ft(L(16.8), 0.5, 0, 1, "expo.out"); tt["pm25"][1].ft(L(16.8), 0.5, -12, 0, "expo.out")
    for jx in range(6): lab_op["pm25"][jx].ft(L(17.3) + 0.04 * jx, 0.3, 0, 1).to(L(22.9), 0.25, 0.35)
    r_op["pm25"][0].ft(L(22.9), 0.25, 0, 1); r_op["pm25"][1].ft(L(25.9), 0.25, 0, 1)
    def switch(frm, to, at):
        for p in [tt[frm][0], *lab_op[frm], *r_op[frm], kv_op, kl_op, k2op]: p.to(L(at), 0.2, 0)
        tt[to][0].ft(L(at + 0.2), 0.45, 0, 1, "expo.out"); tt[to][1].ft(L(at + 0.2), 0.45, -12, 0, "expo.out")
        for p in lab_op[to]: p.ft(L(at + 0.25), 0.3, 0, 0.35)
    def run(key, i, v_at, val):
        band = BANDS[key][0]
        k1x.to(L(v_at - 0.3), 0.6, XS[key] - PX0, "power3.inOut")
        kv_x.set(L(v_at), XS[key] - XS["pm25"]); kv_txt.append((L(v_at), str(val))); kv_op.to(L(v_at), 0.25, 1)
        brx.to(L(v_at - 0.3), 0.45, (band - 2) * PW, "power3.inOut")
        for p in r_op[key]: p.to(L(v_at + 0.1), 0.25, 1)
        kl_x.set(L(v_at + 0.2), XS[key] - XS["pm25"]); kl_off.set(L(v_at + 0.2), 260)
        kl_op.to(L(v_at + 0.2), 0.45, 1, "power2.inOut"); kl_off.ft(L(v_at + 0.2), 0.45, 260, 0, "power2.inOut")
        k2x.set(L(v_at + 0.55), XB[key] - XB["pm25"]); k2s.set(L(v_at + 0.55), 0.4)
        k2op.to(L(v_at + 0.55), 0.4, 1, "back.out(1.8)"); k2s.ft(L(v_at + 0.55), 0.4, 0.4, 1, "back.out(1.8)")
        chips[i][0].ft(L(v_at + 0.75), 0.4, 0, 1, "expo.out"); chips[i][2].ft(L(v_at + 0.75), 0.4, -14, 0, "expo.out")
        fly(i, v_at + 1.25, key)
    switch("pm25", "pm10", 34.56); run("pm10", 1, 35.76, 140)
    switch("pm10", "no2", 36.96); run("no2", 2, 38.64, 45)
    for i, w in ((1, 40.32), (2, 41.52)):
        chips[i][3].to(L(w), 0.15, 1.2).to(L(w) + 0.15, 0.3, 1)
    # bracket frames + band edges + knob line
    b.append(el("group", [el("group", [corners(-bw / 2, -bh / 2, bw, bh, 20, 3)], x=bcx, y=R1 - 13 + bh / 2, scale=br1[1], opacity=br1[0]),
                          el("group", [corners(-bw / 2, -bh / 2, bw, bh, 20, 3)], x=bcx, y=R2 - 13 + bh / 2, scale=br2[1], opacity=br2[0]),
                          el("group", [el("line", x1=xa, y1=R1 + TH + 24, x2=xa, y2=R2 - 24, stroke=INK2, sw=2, dash="6 7", cap="butt"),
                                       el("line", x1=xb_, y1=R1 + TH + 24, x2=xb_, y2=R2 - 24, stroke=INK2, sw=2, dash="6 7", cap="butt")], opacity=map_op)],
                x=brx))
    xs = XS["pm25"]
    b.append(el("group", [el("line", x1=xs, y1=R1 + TH + 6, x2=xs, y2=R2 - 6, stroke=INK, sw=3, cap="butt", dash=dash_phase(kl_off.e()[1:], 8, 7))],
                x=kl_x, opacity=kl_op))
    b.append(el("circle", x=xs, y=f"={R1 + TH + 6}+" + kd_y.e()[1:], r=7, fill=YEL[1], stroke=INK, sw=2, opacity=kd_op))
    b.append(el("group", [text(xs + 22, (R1 + R2) // 2 - 6 + 17, "48% along the band, on both scales", 28)], x=pct[1], opacity=pct[0]))
    b.append(el("circle", x=f"={PX0}+" + k1x.e()[1:], y=R1 + 12, r=18.5, fill="#FFFFFF", stroke=INK, sw=3, opacity=k1op))
    kv_expr = "='75'" if not kv_txt else "=" + "".join(f"T<{f3(t)}?'{prev}':" for (t, _), prev in zip(kv_txt, ["75"] + [v for _, v in kv_txt])) + f"'{kv_txt[-1][1]}'"
    b.append(el("group", [text(xs, R1 - 72 + 40 * LH / 2, kv_expr, 40, 700, align="center", ls=-0.8, raw=True)], x=kv_x, y=kv_y, opacity=kv_op))
    b.append(el("group", [el("circle", x=0, y=0, r=18.5, fill="#FFFFFF", stroke=INK, sw=3)],
                x=f"={f3(XB['pm25'])}+" + k2x.e()[1:], y=R2 + 12, scale=k2s, opacity=k2op))
    k.append(el("group", b, opacity=body_fade(Pr(1))))
    for i, (v, g) in enumerate(CHIP):
        x0 = XB[["pm25", "pm10", "no2"][i]]
        op = chips[i][0].to(L(42.35), 0.25, 0)
        k.append(chip(f"={f3(x0)}+" + chips[i][1].e()[1:], f"={R2 + 126}+" + chips[i][2].e()[1:], v, g, scale=chips[i][3], opacity=op))
    return el("scene", k, id="pan", dur=round(T_CYL - T_PANEL, 2), chapter="Breakpoints")

# ================================================================ cylinders (42.9 – 49.5)
def cylinders():
    L = lambda g: round(g - T_CYL, 2)
    k = [text(192, 112 + 17, "Breakpoints: CPCB National Air Quality Index (2014) · readings are illustrative", 28, fill=INK2)]
    dim = lambda p, i: p.to(L(47.85), 0.3, 0.35) if i else p
    for i, x in enumerate(CYLX):
        k.append(el("group", disc(x, CYL_BASE, 98, "#FFF0B5", "#D8F3FF"), opacity=dim(Pr(0).ft(0.05 + 0.06 * i, 0.35, 0, 1), i)))
    for i, (x, v) in enumerate(zip(CYLX, VALS)):
        h = v * CYL_PX
        g = (YEL, ("#FFF3C2", "#FFE27A")) if i < 2 else (LGR, ("#EDFBD2", "#D3F09A"))
        cl = clip(el("rect", x=x - 90, y=CYL_BASE - h - 40, w=180, h=h + 66))
        k.append(el("group", [el("group", cylinder(x, CYL_BASE, CYL_W, h, *g[0], *g[1]), y=Pr(h + 40).ft(0.3 + 0.1 * i, 0.9, h + 40, 0, "expo.out"))],
                    clip=cl, opacity=dim(Pr(1), i)))
        cg = YEL if i < 2 else LGR
        k.append(chip(x, f"={f3(CYL_BASE - h - 86)}+" + Pr(12).ft(0.95 + 0.1 * i, 0.4, 12, 0, "expo.out").e()[1:], str(v), cg,
                      opacity=dim(Pr(0).ft(0.95 + 0.1 * i, 0.4, 0, 1, "expo.out"), i)))
    for i, x in enumerate(CYLX):
        k.append(tile(i, POLL[i][0], G_PAL[i], x, CYL_LY, scale=CYL_TS, opacity=dim(Pr(1), i)))
    AVG_Y = round(CYL_BASE - 111 * CYL_PX)
    dimm = lambda p: p.to(L(47.45), 0.3, 0.3)
    k.append(el("line", x1=600, y1=AVG_Y, x2=1320, y2=AVG_Y, stroke=INK, sw=3, cap="butt",
                dash=dash_phase(Pr(720).ft(L(44.6), 0.7, 720, 0, "power2.inOut").e()[1:], 10, 9), opacity=dimm(Pr(0).set(L(44.6), 1))))
    k.append(el("circle", x=Pr(600).ft(L(44.7), 1.2, 600, 1320, "none", rep=1), y=AVG_Y, r=7, fill=INK, opacity=dimm(Pr(0).set(L(44.7), 1))))
    k.append(el("group", [corners(-140, -42, 280, 84, 18, 3), text(0, -42 + 10 + 17, "mean of the three", 28, fill=INK2, align="center"),
                          text(0, -42 + 10 + 34 + 20.6, "average ≈ 111", 34, 600, align="center", ls=-0.68)],
                x=1480, y=AVG_Y, scale=Pr(0.92).ft(L(45.92), 0.4, 0.92, 1, "expo.out"), opacity=dimm(Pr(0).ft(L(45.92), 0.4, 0, 1, "expo.out"))))
    k.append(el("rect", x=1330, y=AVG_Y - 2, w=f"=300*" + Pr(0).ft(L(47.12), 0.3, 0, 1, "power3.out").e()[1:], h=5, fill="#E5484D", opacity=dimm(Pr(1))))
    top = CYL_BASE - 149 * CYL_PX - 250
    k.append(el("group", [text(CYLX[0], top + 17, "highest sub-index", 28, fill=INK2, align="center"),
                          text(CYLX[0], top + 34 + 84 * LH / 2, "AQI = 149", 84, 700, align="center", ls=-1.68)],
                y=Pr(14).ft(L(48.0), 0.5, 14, 0, "expo.out"), opacity=Pr(0).ft(L(48.0), 0.5, 0, 1, "expo.out")))
    fc = clip(el("circle", x=CYLX[0], y=round(CYL_BASE - 149 * CYL_PX), r=Pr(0).ft(L(48.9), 0.6, 0, 2300, "power3.in").e()))
    k.append(el("rect", x=0, y=0, w=1920, h=1080, fill=lin(*YEL, 0, 0, 0, 1080), clip=fc))
    return el("scene", k, id="cyl", dur=round(T_GAUGE - T_CYL, 2), chapter="Worst, not average")

# ================================================================ gauge + outro (49.5 – 61.46)
GC, GR, GW = (960, 690), 380, 70
def arc_pt(deg, r): a = math.radians(deg); return GC[0] + r * math.cos(a), GC[1] - r * math.sin(a)
NEEDLE_DEG = 180 - (2 + 0.485) * 30
OUT = round(T_OUTRO - T_GAUGE, 2)  # 5.85

def gauge():
    out_fade = lambda p: p.to(5.5, 0.25, 0, "power2.in")
    g = [el("group", [el("path", d=f"M{f3(arc_pt(180, GR + GW/2)[0])},{GC[1]} A{GR + GW/2},{GR + GW/2} 0 0 1 {f3(arc_pt(0, GR + GW/2)[0])},{GC[1]}", stroke=INK, sw=2.5),
                      el("path", d=f"M{f3(arc_pt(180, GR - GW/2)[0])},{GC[1]} A{GR - GW/2},{GR - GW/2} 0 0 1 {f3(arc_pt(0, GR - GW/2)[0])},{GC[1]}", stroke=INK, sw=2.5)],
                opacity=Pr(0).ft(0.5, 0.3, 0, 1))]
    labs = []
    for j, (name, rng, c, c2) in enumerate(CAT):
        a0 = -90 + 30 * j + 1.2; span = 30 - 2.4
        k = f"p2o(clamp((T-{f3(0.55 + 0.08 * j)})/0.35,0,1))"
        dimp = Pr(1).to(1.54, 0.3, 0.3) if j != 2 else Pr(1)
        g.append(el("circle", x=GC[0], y=GC[1], r=GR, arc=1, **{"from": a0}, to=f"={f3(a0)}+{f3(span)}*{k}", stroke=c, sw=GW, cap="butt",
                    opacity=f"=({k})>0?{dimp.e()[1:] if dimp.segs else 1}:0"))
        mx, my = arc_pt(180 - j * 30 - 15, GR + (118 if j in (2, 3) else 92))
        al = "right" if j < 2 else ("left" if j > 3 else "center")
        lx = {"right": mx - 230, "left": mx, "center": mx - 115}[al]
        ax = {"right": lx + 230, "left": lx, "center": lx + 115}[al]
        nl = wrap(name, 28, 400, 230)
        top = my - 30
        lop = out_fade((Pr(0).ft(0.75 + 0.06 * j, 0.3, 0, 1).to(1.54, 0.3, 0.3)) if j != 2 else Pr(0).ft(0.75 + 0.06 * j, 0.3, 0, 1))
        labs.append(el("group", [text(ax, top + len(nl) * 28 * 1.15 / 2, "\n".join(nl), 28, align=al, lh=1.15),
                                 text(ax, top + len(nl) * 28 * 1.15 + 26 * 1.15 / 2, rng, 26, fill=INK2, align=al)], opacity=lop))
    g.append(el("group", [el("line", x1=0, y1=0, x2=-GR + 60, y2=0, stroke=INK, sw=8)], x=GC[0], y=GC[1],
                rot=Pr(0).ft(0.9, 1.0, 0, 180 - NEEDLE_DEG, "back.out(1.3)")))
    g.append(el("circle", x=GC[0], y=GC[1], r=26, fill="#FFFFFF", stroke=INK, sw=4))
    g += labs
    g.append(el("group", [text(GC[0], GC[1] + 40 + 96 * LH / 2, "149", 96, 700, align="center", ls=-1.92)],
                y=Pr(12).ft(1.1, 0.5, 12, 0, "expo.out"), opacity=out_fade(Pr(0).ft(1.1, 0.5, 0, 1, "expo.out"))))
    g.append(el("group", [text(GC[0], GC[1] + 150 + 36 * LH / 2, "Moderately polluted", 36, align="center")],
                y=Pr(10).ft(1.54, 0.45, 10, 0, "expo.out"), opacity=out_fade(Pr(0).ft(1.54, 0.45, 0, 1, "expo.out"))))
    sc = 0.184; tx, ty = 1266 + 160 - sc * GC[0], 170 + 480 + 100 - sc * GC[1]
    allg = el("group", g, x=Pr(0).to(5.55, 0.85, tx, "power3.inOut"), y=Pr(0).to(5.55, 0.85, ty, "power3.inOut"),
              scale=Pr(1).to(5.55, 0.85, sc, "power3.inOut"), opacity=Pr(1).to(6.42, 0.15, 0))
    prom = el("group", [corners(-150, -55, 300, 110, 20, 3), text(0, -55 + 14 + 26 * LH / 2, "Prominent pollutant", 26, fill=INK2, align="center"),
                        text(0, -55 + 14 + 26 * LH + 44 * LH / 2, "PM2.5", 44, 600, align="center", ls=-0.88)],
              x=1580, y=GC[1] + 95, scale=Pr(0.9).ft(2.98, 0.45, 0.9, 1, "expo.out"), opacity=out_fade(Pr(0).ft(2.98, 0.45, 0, 1, "expo.out")))
    src = text(192, 112 + 17, "Categories: CPCB National Air Quality Index (2014) · segments drawn equal", 28, fill=INK2,
               opacity=out_fade(Pr(0).ft(1.0, 0.4, 0, 1)))
    fc = clip(el("circle", x=GC[0], y=GC[1], r=Pr(1300).ft(0, 0.75, 1300, 26, "power3.inOut").e()))
    flood = el("rect", x=0, y=0, w=1920, h=1080, fill=lin(*YEL, 0, 0, 0, 1080), clip=fc, opacity=Pr(1).set(0.76, 0))
    ground = el("rect", x=0, y=0, w=1920, h=1080, fill=GROUND, opacity=Pr(1).to(5.7, 0.6, 0, "power2.inOut"))
    return el("group", [ground, allg, prom, src, flood], dur=round(T_OUTRO + 1.1 - T_GAUGE, 2))

def outro():
    k = skyline(False) + monitor() + kick_name(MON[0], 800, "Air quality", "Monitoring station")
    def words(ws, times, top, weight, fill):
        x, out = 192, []
        for w, t in zip(ws, times):
            t = round(t - T_GAUGE, 2)
            out.append(el("group", [text(x, top + 70 * 1.1 / 2, w, 70, weight, fill=fill, ls=-1.4)],
                          y=Pr(14).ft(t, 0.35, 14, 0, "expo.out"), opacity=Pr(0).ft(t, 0.35, 0, 1, "expo.out")))
            x += tw(w + "\u00a0", 70, weight, -1.4)
        return out
    k += words(["AQI", "=", "your", "worst", "pollutant"], [56.27, 56.6, 57.15, 57.31, 57.55], 170, 600, INK)
    k += words(["not", "your", "average", "air"], [58.35, 58.51, 58.67, 59.23], 254, 400, INK2)
    k.append(phone(final=True))
    return el("group", k, at=OUT)

def final_scene():
    return el("scene", [outro(), gauge()], id="end", dur=round(T_END - T_GAUGE, 2), chapter="Category")

# ================================================================ captions (overlay, video time t)
FIX = {"subindex": "sub-index", "meter.": "metre.", "11,": "111,"}
def captions():
    d = json.load(open(os.path.join(SRC, "assets", "transcript.json")))
    words = d if isinstance(d, list) else d["words"]
    groups, cur = [], []
    for i, w in enumerate(words):
        t = FIX.get(w["text"], w["text"]); cur.append({**w, "text": t})
        nxt = words[i + 1] if i + 1 < len(words) else None
        if t[-1] in ".,?!" or len(cur) >= 5 or nxt is None or nxt["start"] - w["end"] > 0.15:
            groups.append(cur); cur = []
    out = []
    for gi, g in enumerate(groups):
        st, en = max(0.1, g[0]["start"] - 0.05), g[-1]["end"] + 0.1
        if gi + 1 < len(groups): en = min(en, groups[gi + 1][0]["start"] - 0.06)
        txt = " ".join(w["text"].rstrip(",.") if k == len(g) - 1 else w["text"] for k, w in enumerate(g))
        op = (f"=t<{st:.2f}?0:(t<{st+0.1:.2f}?p1o((t-{st:.2f})/0.1):(t<{en-0.1:.2f}?1:(t<{en:.2f}?1-p2i((t-{en-0.1:.2f})/0.1):0)))")
        out.append(el("text", x=960, y=956 + 38 * LH / 2, text=txt, size=38, weight=500, fill=INK, align="center",
                      shadow=f"0 0 10 {GROUND}", opacity=op, when=f"=t>={st:.2f}&&t<{en:.2f}"))
    return out

# ================================================================ document
FNS = """<fn id="lin" args="k">k</fn>
<fn id="p1o" args="k">1-pow(1-k,2)</fn>
<fn id="p2i" args="k">k*k*k</fn>
<fn id="p2o" args="k">1-pow(1-k,3)</fn>
<fn id="p2io" args="k">k&lt;0.5?4*k*k*k:1-pow(2-2*k,3)/2</fn>
<fn id="p3i" args="k">k*k*k*k</fn>
<fn id="p3o" args="k">1-pow(1-k,4)</fn>
<fn id="p3io" args="k">k&lt;0.5?8*k*k*k*k:1-pow(2-2*k,4)/2</fn>
<fn id="eo" args="k">k&gt;=1?1:1-pow(2,-10*k)</fn>
<fn id="bo" args="k,s">1+(s+1)*pow(k-1,3)+s*pow(k-1,2)</fn>"""

scenes = [hook(), pollutants(), panel(), cylinders(), final_scene()]
caps = captions()
doc = f"""<?xml version="1.0" encoding="UTF-8"?>
<tsvg version="0.3" title="AQI: your worst pollutant (2D flat)" font="Inter">
  <layouts><layout id="landscape" w="1920" h="1080"/></layouts>
  <options><option id="lang" default="en"><choice id="en" label="English"/></option></options>
  <themes><theme id="paper" bg="{GROUND}" fg="{INK}" accent="#2FE39A"/></themes>
  <defs>
{FNS}
{chr(10).join(DEFS)}
  </defs>
  <assets><font family="Inter" src="fonts/Inter.ttf"/><asset id="vo" src="assets/narration.m4a"/></assets>
  <music src="vo" bus="voice" loop="0" vol="1"/>
  <timeline in="none">
{chr(10).join(scenes)}
  </timeline>
  <overlay>
{chr(10).join(caps)}
  </overlay>
</tsvg>
"""
import re
doc = re.sub(r"@@(\d+)@@", lambda m: LAZY[int(m[1])].e().replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;"), doc)
open(os.path.join(ROOT, "aqi-2d-flat.tsvg"), "w").write(doc)
print("wrote", len(doc), "bytes,", len(DEFS), "defs")
