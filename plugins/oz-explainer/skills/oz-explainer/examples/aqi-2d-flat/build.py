#!/usr/bin/env python3
"""AQI film, style 4: modern 2D flat / tech (AWS explainer look).
Cream ground, 2 px line art, soft gradient-filled hero objects, corner-bracket frames,
dashed connectors with travelling dots, UI sliders, one continuous take
(pull-outs, slide-ins and zoom-throughs; no hard cuts). Re-run after edits."""
import json, os, math

ROOT = os.path.dirname(os.path.abspath(__file__))
os.makedirs(f"{ROOT}/compositions", exist_ok=True)

S = {}
for line in open(f"{ROOT}/assets/vo/starts.tsv"):
    k, st, d = line.split(); S[k] = (float(st), float(d))
T_END = round(S["s8"][0] + S["s8"][1] + 2.0, 2)          # 61.46
T_POLL, T_PANEL, T_CYL, T_GAUGE = 8.30, 16.33, 42.90, 49.50
T_OUTRO = 55.35

GROUND, INK, INK2, CARD = "#FBF7EA", "#232F3E", "#6B7785", "#FFFDF6"
G_MON = ("#56C7F4", "#2FE39A")          # Aurora cylinder: blue top -> green bottom
G_PAL = [("#5BC8F5", "#A9B4FA"), ("#2FE39A", "#A8F0C8"), ("#FFB35C", "#F784B5"), ("#B9A7F5", "#F5A9D8")]
CAT = [("Good", "0–50", "#2E9E5B", "#7BD39A"), ("Satisfactory", "51–100", "#92C83E", "#C9E98C"),
       ("Moderately polluted", "101–200", "#F2C200", "#FFE27A"), ("Poor", "201–300", "#F08A00", "#FFC07A"),
       ("Very poor", "301–400", "#E53935", "#F79A97"), ("Severe", "401–500", "#9E1B1B", "#D96A6A")]
YEL = ("#FFE27A", "#F2B800")
LGR = ("#D3F09A", "#8CC63F")

BASE_CSS = f"""
#root {{ position:absolute; inset:0; font-family:Inter, sans-serif; color:{INK}; }}
.abs {{ position:absolute; }}
.num {{ font-weight:800; font-variant-numeric: tabular-nums; letter-spacing:-0.02em; }}
sub {{ font-size:0.62em; vertical-align:-0.18em; }}
.kick {{ font-size:28px; color:{INK2}; font-weight:400; }}
.name {{ font-size:34px; font-weight:400; }}
"""

import re
# GSAP TRAP (read this): a fromTo whose FROM state has opacity:1 renders that state immediately,
# so the element is visible from t=0 even if the tween starts at 40 s ("immediateRender").
# _fix() rewrites every `fromTo(el,{opacity:1,...},{opacity:1,...},t)` into two tweens:
# a 0.01 s reveal (opacity 0 -> 1) at t, then the move. In new code, use reveal_move() from
# scripts/hf_helpers.py instead of this regex.
# NOTE: this example hard-codes times (L(18.2) etc.). New films should use cue("word") from
# scripts/hf_helpers.py so re-voicing never breaks timings.
_MV = re.compile(r'tl\.fromTo\(("[^"]+"), \{opacity:1, (.*?)\}, \{opacity:1, (.*?)\}, ([^;]+)\);')
def _fix(js):
    return _MV.sub(lambda m: f'tl.fromTo({m[1]}, {{opacity:0}}, {{opacity:1, duration:0.01}}, {m[4]}); tl.fromTo({m[1]}, {{{m[2]}}}, {{{m[3]}}}, {m[4]});', js)

def scene(cid, css, body, js):
    js = _fix(js)
    return f"""<template>
  <style>{BASE_CSS}{css}</style>
  <div id="root" data-composition-id="{cid}" data-width="1920" data-height="1080">
{body}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{js}
    window.__timelines["{cid}"] = tl;
  </script>
</template>
"""

def ind(lines): return "\n".join("    " + l for l in lines)

def grad(gid, a, b, vertical=True):
    x2, y2 = ("0", "1") if vertical else ("1", "0")
    return f'<linearGradient id="{gid}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'

def corners(x, y, w, h, L=24, sw=3, color=INK):
    d = (f"M{x},{y+L} V{y} H{x+L} M{x+w-L},{y} H{x+w} V{y+L} "
         f"M{x+w},{y+h-L} V{y+h} H{x+w-L} M{x+L},{y+h} H{x} V{y+h-L}")
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linecap="round"/>'

def cylinder(cx, base, w, h, gid, gtop, sw=2.5, ry=None):
    """Aurora-style cylinder: gradient body, lighter top ellipse, ink outline."""
    ry = ry or w * 0.17
    x0, x1, top = cx - w / 2, cx + w / 2, base - h
    return (f'<path d="M{x0},{top} V{base} A{w/2},{ry} 0 0 0 {x1},{base} V{top}" fill="url(#{gid})" stroke="{INK}" stroke-width="{sw}"/>'
            f'<ellipse cx="{cx}" cy="{top}" rx="{w/2}" ry="{ry}" fill="url(#{gtop})" stroke="{INK}" stroke-width="{sw}"/>')

def disc(cx, cy, rx, color_a, color_b, gid):
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx+26}" ry="{(rx+26)*0.3}" fill="url(#{gid})" opacity="0.55"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{rx*0.3}" fill="#FFFFFF" stroke="{INK}" stroke-width="2"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="{rx*0.78}" ry="{rx*0.78*0.3}" fill="none" stroke="{INK}" stroke-width="1.5"/>')

# ---------------- shared: skyline + monitor + phone (hook and outro) ----------------
MON = (720, 505)        # monitor cylinder centre
def skyline(pfx):
    """Thin line-art city along a ground line; each stroke gets a draw-on class."""
    g = [f'<line class="{pfx}-draw" x1="150" y1="770" x2="1170" y2="770" stroke="{INK}" stroke-width="2.5"/>']
    blds = [(190, 560, 120), (330, 470, 110), (460, 600, 90), (900, 520, 120), (1040, 610, 100)]
    for (x, top, w) in blds:
        g.append(f'<path class="{pfx}-draw" d="M{x},770 V{top} H{x+w} V770" fill="none" stroke="{INK}" stroke-width="2"/>')
        for r in range(int((770 - top - 40) // 46)):
            for c in range(int((w - 24) // 30)):
                wx, wy = x + 16 + c * 30, top + 24 + r * 46
                g.append(f'<rect class="{pfx}-win" x="{wx}" y="{wy}" width="14" height="22" fill="none" stroke="{INK}" stroke-width="1.5"/>')
    # trees
    for tx in (610, 820, 1150):
        g.append(f'<line class="{pfx}-draw" x1="{tx}" y1="770" x2="{tx}" y2="725" stroke="{INK}" stroke-width="2"/>'
                 f'<circle class="{pfx}-draw" cx="{tx}" cy="705" r="24" fill="none" stroke="{INK}" stroke-width="2"/>')
    return "".join(g)

def monitor_svg(pfx):
    cx, cy = MON
    return (f'<defs>{grad(pfx+"-gm", *G_MON)}{grad(pfx+"-gmt", "#BDEBFB", "#9FF3CB")}{grad(pfx+"-gd", "#B6F5CF", "#D8F3FF", False)}</defs>'
            + disc(cx, 770, 90, "#B6F5CF", "#D8F3FF", pfx + "-gd")
            + f'<line x1="{cx}" y1="770" x2="{cx}" y2="585" stroke="{INK}" stroke-width="5"/>'
            + cylinder(cx, 585, 130, 150, pfx + "-gm", pfx + "-gmt")
            + "".join(f'<line class="{pfx}-vent" x1="{cx-40+k*20}" y1="{470+30}" x2="{cx-40+k*20}" y2="{560}" stroke="{INK}" stroke-width="1.5" opacity="0.6"/>' for k in range(5))
            + f'<circle cx="{cx+46}" cy="470" r="6" fill="#FFFFFF" stroke="{INK}" stroke-width="1.5"/>')

def phone(pfx, final=False):
    if final:
        segs = ""
        for j, c in enumerate(CAT):
            a0, a1 = math.radians(180 - j * 30), math.radians(180 - (j + 1) * 30)
            r = 70; cx, cy = 160, 100
            x0, y0 = cx + r * math.cos(a0), cy - r * math.sin(a0)
            x1, y1 = cx + r * math.cos(a1), cy - r * math.sin(a1)
            segs += f'<path d="M{x0:.1f},{y0:.1f} A{r},{r} 0 0 1 {x1:.1f},{y1:.1f}" fill="none" stroke="{c[2]}" stroke-width="18"/>'
        na = math.radians(180 - 74.6)
        segs += f'<line x1="160" y1="100" x2="{160+58*math.cos(na):.1f}" y2="{100-58*math.sin(na):.1f}" stroke="{INK}" stroke-width="4" stroke-linecap="round"/><circle cx="160" cy="100" r="7" fill="{INK}"/>'
        extra = (f'<div class="abs kick" style="left:28px;top:384px;">Prominent pollutant</div>'
                 f'<div class="abs" style="left:28px;top:414px;font-size:32px;">PM2.5 &middot; 149</div>'
                 f'<svg id="{pfx}-mini" class="abs" style="left:6px;top:480px;" width="320" height="120">{segs}</svg>')
    else:
        extra = f'<div class="abs kick" style="left:28px;top:400px;width:280px;line-height:1.35;">Example reading &middot; illustrative</div>'
    roll = "<br>".join(["087", "112", "135", "149"] if not final else ["149"])
    return f"""
    <div id="{pfx}-phone" data-layout-allow-overflow class="abs" style="left:1260px;top:170px;width:360px;height:720px;border-radius:52px;border:3px solid {INK};background:{CARD};">
      <div class="abs" style="left:130px;top:18px;width:100px;height:12px;border-radius:6px;border:2px solid {INK};"></div>
      <div class="abs kick" style="left:28px;top:60px;">Air quality &middot; now</div>
      <div class="abs" style="left:28px;top:90px;font-size:30px;">AQI (India)</div>
      <div class="abs num" style="left:22px;top:136px;font-size:150px;line-height:1;height:160px;overflow:hidden;width:310px;font-weight:700;" data-layout-allow-overflow>
        <div id="{pfx}-roll" style="position:relative;">{roll}</div>
      </div>
      <div id="{pfx}-pill" class="abs" style="left:28px;top:318px;padding:9px 20px;border-radius:26px;border:2px solid {INK};background:linear-gradient(90deg,{YEL[0]},{YEL[1]});font-size:28px;">Moderately polluted</div>
      {extra}
    </div>"""

# ================================ hook (s1) ================================
def hook():
    cx, cy = MON
    s0 = 2.2
    css = f"""#hook-world {{ position:absolute; left:0; top:0; width:1920px; height:1080px; transform-origin:0 0; }}"""
    body = f"""
    <div id="hook-world">
      <svg class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible">{skyline("hook")}{monitor_svg("hook")}</svg>
      <div id="hook-lab" class="abs" style="left:{cx-200}px;top:800px;width:400px;text-align:center;opacity:0"><div class="kick">Air quality</div><div class="name">Monitoring station</div></div>
      <div id="hook-tag" class="abs" style="left:{cx+110}px;top:{cy-120}px;width:240px;height:92px;opacity:0">
        <svg class="abs" width="240" height="92" style="left:0;top:0;overflow:visible">{corners(0,0,240,92,18,3)}</svg>
        <div class="abs" style="left:0;top:8px;width:240px;text-align:center;"><div class="kick">PM2.5 measured</div><div class="num" style="font-size:34px;font-weight:600">75 µg/m³</div></div>
      </div>
    </div>
    <svg class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible">
      <line id="hook-link" x1="{cx+365}" y1="{cy-78}" x2="1255" y2="{cy-78}" stroke="{INK}" stroke-width="2.5" stroke-dasharray="8 8" opacity="0"/>
      <circle id="hook-dot" cx="{cx+365}" cy="{cy-78}" r="7" fill="{G_MON[1]}" stroke="{INK}" stroke-width="2" opacity="0"/>
    </svg>
    <div id="hook-neq" class="abs" style="left:{(cx+365+1255)//2-38}px;top:{cy-116}px;width:76px;height:76px;border-radius:50%;border:2.5px solid {INK};background:{CARD};display:flex;align-items:center;justify-content:center;font-size:48px;color:#E5484D;opacity:0">≠</div>
    {phone("hook")}
    """
    j = []
    J = j.append
    # pull-out reveal from the gradient cylinder (Aurora 0:07.5)
    J(f'tl.fromTo("#hook-world", {{x:{960-s0*cx:.0f}, y:{540-s0*cy:.0f}, scale:{s0}}}, {{x:0, y:0, scale:1, duration:1.7, ease:"power2.inOut"}}, 0);')
    J(f'tl.fromTo(".hook-draw", {{strokeDasharray:1400, strokeDashoffset:1400}}, {{strokeDashoffset:0, duration:1.4, ease:"power2.out", stagger:0.04}}, 0.5);')
    J(f'tl.fromTo(".hook-win", {{opacity:0}}, {{opacity:1, duration:0.2, stagger:0.01}}, 1.1);')
    J(f'tl.fromTo("#hook-lab", {{opacity:0, y:10}}, {{opacity:1, y:0, duration:0.5, ease:"expo.out"}}, 1.4);')
    J(f'tl.fromTo("#hook-phone", {{opacity:0, x:80}}, {{opacity:1, x:0, duration:0.8, ease:"expo.out"}}, 1.2);')
    J(f'tl.fromTo("#hook-roll", {{y:0}}, {{y:-450, duration:0.75, ease:"power3.out"}}, 2.2);')
    J(f'tl.fromTo("#hook-pill", {{opacity:0, scale:0.85}}, {{opacity:1, scale:1, duration:0.4, ease:"back.out(1.6)"}}, 2.95);')
    J(f'tl.fromTo("#hook-tag", {{opacity:0, scale:0.9}}, {{opacity:1, scale:1, duration:0.45, ease:"expo.out"}}, 4.96);')
    J(f'tl.fromTo("#hook-link", {{opacity:1, strokeDashoffset:420}}, {{opacity:1, strokeDashoffset:0, duration:0.45, ease:"power2.out"}}, 5.15);')
    J(f'tl.fromTo("#hook-dot", {{opacity:1, x:0}}, {{opacity:1, x:{1255-(cx+365)}, duration:1.0, ease:"none", repeat:1}}, 5.3);')
    J(f'tl.fromTo("#hook-neq", {{opacity:0, scale:0.5}}, {{opacity:1, scale:1, duration:0.4, ease:"back.out(2)"}}, 5.68);')
    # zoom-through into the monitor's gradient body (SecHub 0:22 shield)
    J(f'tl.to(".hook-vent", {{opacity:0, duration:0.3}}, 7.3);')
    J(f'tl.to(["#hook-link","#hook-dot","#hook-neq","#hook-tag","#hook-lab"], {{opacity:0, duration:0.3, ease:"power2.in"}}, 7.3);')
    J(f'tl.to("#hook-phone", {{x:700, opacity:0, duration:0.5, ease:"power3.in"}}, 7.3);')
    J(f'tl.to("#hook-world", {{x:{960-20*cx:.0f}, y:{540-20*(cy+20):.0f}, scale:20, duration:0.85, ease:"power3.in"}}, 7.45);')
    return scene("hook", css, body, ind(j))

# ================================ pollutants (s2) ================================
POLL = [("PM2.5", "PM2.5", 24), ("PM10", "PM10", 24), ("NO2", "NO<sub>2</sub>", 24), ("SO2", "SO<sub>2</sub>", 24),
        ("CO", "CO", 8), ("O3", "O<sub>3</sub>", 8), ("NH3", "NH<sub>3</sub>", 24), ("Pb", "Pb", 24)]
TX = [960 + (i - 3.5) * 200 for i in range(8)]
TY = 560
HUB = (960, 290)
COLX, COLY, COLS = 340, [345, 530, 715], 0.8     # tile column inside the panel

def tile(pfx, i, x, y, lab, pal):
    a, b = pal
    return (f'<div id="{pfx}-t{i}" class="abs tile" style="left:{x-75:.0f}px;top:{y-75:.0f}px;background:linear-gradient(135deg,{a},{b});">'
            f'<div class="tin">{lab}</div></div>')

TILE_CSS = f""".tile {{ width:150px; height:150px; border-radius:24px; border:2.5px solid {INK}; }}
.tin {{ position:absolute; left:23px; top:23px; width:104px; height:104px; border-radius:50%; background:#FFFFFF; border:2px solid {INK};
        display:flex; align-items:center; justify-content:center; font-size:32px; font-weight:600; }}"""

def pollutants():
    off = T_POLL
    L = lambda g: round(g - off, 2)
    css = TILE_CSS + f"""
    #poll-flood {{ position:absolute; left:0; top:0; width:1920px; height:1080px; background:linear-gradient(180deg,#46D0DA,#36DEAA); }}
    .trk {{ position:absolute; width:140px; height:14px; border-radius:7px; border:2px solid {INK}; background:#FFF; overflow:hidden; }}
    .fill {{ position:absolute; left:0; top:0; width:140px; height:14px; transform-origin:left center; }}
    .knob {{ position:absolute; width:26px; height:26px; margin:-6px 0 0 -13px; border-radius:50%; background:#FFF; border:2.5px solid {INK}; }}
    .alab {{ position:absolute; width:160px; text-align:center; font-size:28px; }}"""
    b = ['<div id="poll-flood"></div>']
    hx, hy = HUB
    b.append(f'<div id="poll-hublab" class="abs" style="left:{hx+130}px;top:{hy-34}px;opacity:0"><div class="kick">One station</div><div class="name">Monitor</div></div>')
    # connectors
    lines, dots = [], []
    for i, x in enumerate(TX):
        lines.append(f'<line id="poll-c{i}" x1="{hx}" y1="{hy+112}" x2="{x:.0f}" y2="{TY-82}" stroke="{INK}" stroke-width="2" stroke-dasharray="7 8" opacity="0"/>')
        dots.append(f'<circle id="poll-d{i}" cx="{hx}" cy="{hy+112}" r="6" fill="{G_PAL[i%4][0]}" stroke="{INK}" stroke-width="1.5" opacity="0"/>')
    b.append(f'<svg class="abs" width="1920" height="1080" style="left:0;top:0">{"".join(lines)}{"".join(dots)}</svg>')
    for i, (key, lab, h) in enumerate(POLL):
        x = TX[i]
        b.append(tile("poll", i, x, TY, lab, G_PAL[i % 4]))
        a, c = G_PAL[i % 4]
        b.append(f'<div id="poll-s{i}" class="abs" style="left:{x-70:.0f}px;top:{TY+108}px;width:140px;height:40px;opacity:0">'
                 f'<div class="trk" style="left:0;top:0"><div id="poll-f{i}" class="fill" style="background:linear-gradient(90deg,{a},{c});"></div></div>'
                 f'<div id="poll-k{i}" class="knob" style="left:2px;top:0px;"></div></div>')
        b.append(f'<div id="poll-a{i}" class="alab" style="left:{x-80:.0f}px;top:{TY+140}px;opacity:0">{h} h avg</div>')
    b.append(f'<div id="poll-hub" class="abs" style="left:{hx-110}px;top:{hy-110}px;width:220px;height:220px;border-radius:50%;border:2.5px solid {INK};background:linear-gradient(180deg,{G_MON[0]},{G_MON[1]});opacity:0">'
             f'<svg class="abs" style="left:60px;top:44px" width="100" height="130"><defs>{grad("poll-hi","#FFFFFF","#E8FFF4")}{grad("poll-hit","#FFFFFF","#FFFFFF")}</defs>{cylinder(50,120,84,90,"poll-hi","poll-hit",2)}</svg></div>')
    j = []; J = j.append
    # gradient flood shrinks into the hub (continuation of the zoom-through)
    J(f'tl.fromTo("#poll-flood", {{clipPath:"inset(0px 0px 0px 0px round 0px)"}}, {{clipPath:"inset({hy-110}px {1920-hx-110}px {1080-hy-110}px {hx-110}px round 110px)", duration:0.75, ease:"power3.inOut"}}, 0);')
    J(f'tl.fromTo("#poll-hub", {{opacity:0}}, {{opacity:1, duration:0.15}}, 0.72);')
    J(f'tl.set("#poll-flood", {{opacity:0}}, 0.88);')
    J(f'tl.fromTo("#poll-hublab", {{opacity:0, x:-10}}, {{opacity:1, x:0, duration:0.5, ease:"expo.out"}}, 0.6);')
    # 8 tiles slide in from the right as a row (Aurora 0:11)
    for i, x in enumerate(TX):
        J(f'tl.fromTo("#poll-t{i}", {{x:{1800 + i*30}}}, {{x:0, duration:0.8, ease:"expo.out"}}, {L(9.36 + 0.05*i)});')
        J(f'tl.fromTo("#poll-c{i}", {{opacity:0, strokeDashoffset:300}}, {{opacity:1, strokeDashoffset:0, duration:0.5, ease:"power2.out"}}, {L(10.0 + 0.04*i)});')
        J(f'tl.fromTo("#poll-d{i}", {{opacity:1, x:0, y:0}}, {{opacity:1, x:{x-HUB[0]:.0f}, y:{TY-82-(HUB[1]+112)}, duration:1.1, ease:"none", repeat:3}}, {L(10.3 + 0.07*i)});')
    # averaging windows as UI sliders
    k = 0
    for i, (_, _, h) in enumerate(POLL):
        if h == 24:
            t = L(11.68 + 0.06 * k); k += 1
            J(f'tl.fromTo("#poll-s{i}", {{opacity:0}}, {{opacity:1, duration:0.2}}, {t});')
            J(f'tl.fromTo("#poll-f{i}", {{scaleX:0}}, {{scaleX:1, duration:0.7, ease:"power2.inOut"}}, {t+0.1:.2f});')
            J(f'tl.fromTo("#poll-k{i}", {{x:0}}, {{x:{140-4}, duration:0.7, ease:"power2.inOut"}}, {t+0.1:.2f});')
            J(f'tl.fromTo("#poll-a{i}", {{opacity:0}}, {{opacity:1, duration:0.25}}, {t+0.35:.2f});')
    for i, w in ((5, 13.04), (4, 13.84)):
        t = L(w)
        J(f'tl.fromTo("#poll-s{i}", {{opacity:0}}, {{opacity:1, duration:0.2}}, {t});')
        J(f'tl.fromTo("#poll-f{i}", {{scaleX:0}}, {{scaleX:0.333, duration:0.6, ease:"power2.inOut"}}, {t+0.1:.2f});')
        J(f'tl.fromTo("#poll-k{i}", {{x:0}}, {{x:{(140-4)/3:.0f}, duration:0.6, ease:"power2.inOut"}}, {t+0.1:.2f});')
        J(f'tl.fromTo("#poll-a{i}", {{opacity:0}}, {{opacity:1, duration:0.25}}, {t+0.3:.2f});')
    # hand-off: row slides off left (Aurora 0:14.2), PM2.5/PM10/NO2 move into the panel's column
    J(f'tl.to(["#poll-hub","#poll-hublab",{",".join(f"\"#poll-c{i}\",\"#poll-d{i}\",\"#poll-s{i}\",\"#poll-a{i}\"" for i in range(8))}], {{opacity:0, duration:0.3, ease:"power2.in"}}, {L(15.5)});')
    for i in range(3, 8):
        J(f'tl.to("#poll-t{i}", {{x:-1500, duration:0.6, ease:"power3.in"}}, {L(15.5 + 0.03*(i-3)):.2f});')
    for i in range(3):
        J(f'tl.to("#poll-t{i}", {{x:{COLX-TX[i]:.0f}, y:{COLY[i]-TY}, scale:{COLS}, duration:0.7, ease:"power3.inOut"}}, {L(15.55 + 0.04*i):.2f});')
    return scene("poll", css, "\n".join(b), ind(j))

# ================================ panel (s3–s5) ================================
PX0, PW = 560, 182          # band strip x0 and band width -> ends 1652
R1, R2, TH = 392, 652, 24   # row track y (top), track height
SETS = {"pm25": ("PM2.5 concentration · µg/m³ · 24-h average", ["0", "30", "60", "90", "120", "250"]),
        "pm10": ("PM10 concentration · µg/m³ · 24-h average", ["0", "50", "100", "250", "350", "430"]),
        "no2":  ("NO<sub>2</sub> concentration · µg/m³ · 24-h average", ["0", "40", "80", "180", "280", "400"])}
IDX = ["0", "50", "100", "200", "300", "400", "500"]
def bx(band, frac): return PX0 + band * PW + frac * PW
XS = {"pm25": bx(2, 14 / 29), "pm10": bx(2, 39 / 149), "no2": bx(1, 4 / 39)}
XB = {"pm25": bx(2, 48 / 99), "pm10": bx(2, 26 / 99), "no2": bx(1, 5 / 49)}
BANDS = {"pm25": (2, "61–90", "101–200"), "pm10": (2, "101–250", "101–200"), "no2": (1, "41–80", "51–100")}
CHIP = [("149", YEL), ("127", YEL), ("56", LGR)]

def panel():
    off = T_PANEL
    L = lambda g: round(g - off, 2)
    css = TILE_CSS + f"""
    .tick {{ position:absolute; width:80px; margin-left:-40px; text-align:center; font-size:28px; color:{INK2}; font-variant-numeric:tabular-nums; }}
    .rng {{ position:absolute; width:{PW}px; text-align:center; font-size:28px; font-weight:600; }}
    .chip {{ position:absolute; height:52px; width:96px; border-radius:26px; border:2px solid {INK}; display:flex; align-items:center; justify-content:center;
             font-size:32px; font-weight:700; font-variant-numeric:tabular-nums; }}
    .rowt {{ position:absolute; font-size:30px; }}
    .knob {{ position:absolute; width:40px; height:40px; border-radius:50%; background:#FFF; border:3px solid {INK}; }}"""
    b = []
    b.append(f'<div id="pan-src" class="abs kick" style="left:192px;top:112px;font-size:28px;opacity:0">Breakpoints: CPCB National Air Quality Index (2014) · readings are illustrative · bands drawn equal width</div>')
    b.append(f'<svg class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible"><rect id="pan-card" x="220" y="168" width="1500" height="712" rx="28" fill="{CARD}" stroke="{INK}" stroke-width="2.5"/>'
             f'<line id="pan-div" x1="525" y1="200" x2="525" y2="850" stroke="{INK}" stroke-width="1.5" stroke-dasharray="6 8" opacity="0"/></svg>')
    # tiles (start where the pollutant scene left them)
    for i in range(3):
        b.append(f'<div id="pan-tw{i}" class="abs" style="left:0;top:0;width:1920px;height:1080px;">{tile("pan", i, COLX, COLY[i], POLL[i][1], G_PAL[i])}</div>')
    # row titles + ticks
    b.append('<div id="pan-body">')
    for key, (title, labs) in SETS.items():
        b.append(f'<div id="pan-tt-{key}" class="rowt" style="left:{PX0}px;top:{R1-120}px;opacity:0">{title}</div>')
        for jx, lab in enumerate(labs):
            b.append(f'<div class="tick pan-lab-{key}" style="left:{PX0+jx*PW}px;top:{R1+50}px;opacity:0">{lab}</div>')
    b.append(f'<div id="pan-tt-idx" class="rowt" style="left:{PX0}px;top:{R2-80}px;opacity:0">Sub-index</div>')
    for jx, lab in enumerate(IDX):
        b.append(f'<div class="tick pan-lab-idx" style="left:{PX0+jx*PW}px;top:{R2+50}px;opacity:0">{lab}</div>')
    # tracks
    segs1 = "".join(f'<rect class="pan-s1" x="{PX0+jx*PW+3}" y="{R1}" width="{PW-6}" height="{TH}" rx="{TH/2}" fill="#FFFFFF" stroke="{INK}" stroke-width="2"/>' for jx in range(6))
    defs = "".join(grad(f"pan-cg{jx}", CAT[jx][3], CAT[jx][2], False) for jx in range(6))
    segs2 = "".join(f'<rect class="pan-s2" x="{PX0+jx*PW+3}" y="{R2}" width="{PW-6}" height="{TH}" rx="{TH/2}" fill="url(#pan-cg{jx})" stroke="{INK}" stroke-width="2"/>' for jx in range(6))
    b.append(f'<svg class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible"><defs>{defs}</defs>{segs1}{segs2}</svg>')
    # range labels in the band, below ticks
    for key, (band, r1, r2) in BANDS.items():
        b.append(f'<div id="pan-r1-{key}" class="rng" style="left:{PX0+band*PW}px;top:{R1+50}px;opacity:0">{r1}</div>')
        b.append(f'<div id="pan-r2-{key}" class="rng" style="left:{PX0+band*PW}px;top:{R2+50}px;opacity:0">{r2}</div>')
    # bracket frames around the active band (VPC Lattice 0:26)
    bw, bh = PW + 20, TH + 26
    b.append(f'<svg id="pan-br1" class="abs" width="{bw}" height="{bh}" style="left:{PX0+2*PW-10}px;top:{R1-13}px;overflow:visible;opacity:0">{corners(0,0,bw,bh,20,3)}</svg>')
    b.append(f'<svg id="pan-br2" class="abs" width="{bw}" height="{bh}" style="left:{PX0+2*PW-10}px;top:{R2-13}px;overflow:visible;opacity:0">{corners(0,0,bw,bh,20,3)}</svg>')
    # connectors between rows: band edges + knob line, travelling dots
    xa, xb_ = PX0 + 2 * PW, PX0 + 3 * PW
    b.append(f'<svg id="pan-map" class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible;opacity:0">'
             f'<line x1="{xa}" y1="{R1+TH+24}" x2="{xa}" y2="{R2-24}" stroke="{INK2}" stroke-width="2" stroke-dasharray="6 7"/>'
             f'<line x1="{xb_}" y1="{R1+TH+24}" x2="{xb_}" y2="{R2-24}" stroke="{INK2}" stroke-width="2" stroke-dasharray="6 7"/></svg>')
    b.append(f'<svg class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible">'
             f'<line id="pan-kl" x1="{XS["pm25"]:.0f}" y1="{R1+TH+6}" x2="{XS["pm25"]:.0f}" y2="{R2-6}" stroke="{INK}" stroke-width="3" stroke-dasharray="8 7" opacity="0"/>'
             f'<circle id="pan-kd" cx="{XS["pm25"]:.0f}" cy="{R1+TH+6}" r="7" fill="{YEL[1]}" stroke="{INK}" stroke-width="2" opacity="0"/></svg>')
    b.append(f'<div id="pan-pct" class="abs" style="left:{XS["pm25"]+22:.0f}px;top:{(R1+R2)//2-6}px;font-size:28px;opacity:0">48% along the band, on both scales</div>')
    # knobs + value chip
    b.append(f'<div id="pan-k1" class="knob" style="left:{PX0-20}px;top:{R1-8}px;opacity:0"></div>')
    b.append(f'<div id="pan-kv" class="abs num" style="left:{XS["pm25"]-80:.0f}px;top:{R1-72}px;width:160px;text-align:center;font-size:40px;font-weight:700;opacity:0">75</div>')
    b.append(f'<div id="pan-k2" class="knob" style="left:{XB["pm25"]-20:.0f}px;top:{R2-8}px;opacity:0"></div>')
    b.append('</div>')
    for i, (v, (ga, gb)) in enumerate(CHIP):
        x = XB[["pm25", "pm10", "no2"][i]]
        b.append(f'<div id="pan-c{i}" class="chip" style="left:{x-48:.0f}px;top:{R2+100}px;background:linear-gradient(90deg,{ga},{gb});opacity:0">{v}</div>')
    j = []; J = j.append
    # card draws around the tiles
    J(f'tl.set(["#pan-t0","#pan-t1","#pan-t2"], {{scale:{COLS}}}, 0);')
    J(f'tl.fromTo("#pan-card", {{strokeDasharray:4600, strokeDashoffset:4600, fillOpacity:0}}, {{strokeDashoffset:0, fillOpacity:1, duration:0.9, ease:"power2.inOut"}}, 0);')
    J(f'tl.fromTo("#pan-div", {{opacity:0}}, {{opacity:1, duration:0.3}}, 0.5);')
    J(f'tl.fromTo("#pan-src", {{opacity:0}}, {{opacity:1, duration:0.4}}, 0.6);')
    # PM2.5 active
    J(f'tl.to(["#pan-tw1","#pan-tw2"], {{opacity:0.35, duration:0.3}}, {L(16.64)});')
    J(f'tl.fromTo("#pan-tt-pm25", {{opacity:0, x:-12}}, {{opacity:1, x:0, duration:0.5, ease:"expo.out"}}, {L(16.8)});')
    J(f'tl.fromTo(".pan-s1", {{opacity:0, x:60}}, {{opacity:1, x:0, duration:0.6, ease:"expo.out", stagger:0.05}}, {L(16.9)});')
    J(f'tl.fromTo(".pan-lab-pm25", {{opacity:0}}, {{opacity:1, duration:0.3, stagger:0.04}}, {L(17.3)});')
    # knob slides to 75 (Aurora slider)
    J(f'tl.fromTo("#pan-k1", {{opacity:1, x:0}}, {{opacity:1, x:{XS["pm25"]-PX0:.0f}, duration:0.9, ease:"power3.inOut"}}, {L(18.2)});')
    J(f'tl.fromTo("#pan-kv", {{opacity:0, y:8}}, {{opacity:1, y:0, duration:0.35, ease:"expo.out"}}, {L(18.64)});')
    # band 61–90
    J(f'tl.fromTo("#pan-br1", {{opacity:0, scale:1.15}}, {{opacity:1, scale:1, duration:0.4, ease:"expo.out"}}, {L(22.72)});')
    J(f'tl.fromTo("#pan-r1-pm25", {{opacity:0}}, {{opacity:1, duration:0.25}}, {L(22.9)});')
    J(f'tl.to(".pan-lab-pm25", {{opacity:0.35, duration:0.25}}, {L(22.9)});')
    # index row on "index"
    J(f'tl.fromTo("#pan-tt-idx", {{opacity:0, x:-12}}, {{opacity:1, x:0, duration:0.5, ease:"expo.out"}}, {L(24.9)});')
    J(f'tl.fromTo(".pan-s2", {{opacity:0, x:60}}, {{opacity:1, x:0, duration:0.6, ease:"expo.out", stagger:0.05}}, {L(25.0)});')
    J(f'tl.fromTo(".pan-lab-idx", {{opacity:0}}, {{opacity:0.35, duration:0.3, stagger:0.04}}, {L(25.3)});')
    J(f'tl.fromTo("#pan-br2", {{opacity:0, scale:1.15}}, {{opacity:1, scale:1, duration:0.4, ease:"expo.out"}}, {L(25.76)});')
    J(f'tl.fromTo("#pan-r2-pm25", {{opacity:0}}, {{opacity:1, duration:0.25}}, {L(25.9)});')
    J(f'tl.fromTo("#pan-map", {{opacity:0}}, {{opacity:1, duration:0.4}}, {L(26.0)});')
    # proportion -> 149
    J(f'tl.fromTo("#pan-kl", {{opacity:1, strokeDashoffset:260}}, {{opacity:1, strokeDashoffset:0, duration:0.8, ease:"power2.inOut"}}, {L(28.3)});')
    J(f'tl.fromTo("#pan-kd", {{opacity:1, y:0}}, {{opacity:1, y:{R2-R1-TH-12}, duration:1.0, ease:"none", repeat:2}}, {L(28.5)});')
    J(f'tl.fromTo("#pan-pct", {{opacity:0, x:-10}}, {{opacity:1, x:0, duration:0.4, ease:"expo.out"}}, {L(28.64)});')
    J(f'tl.fromTo("#pan-k2", {{opacity:0, scale:0.4}}, {{opacity:1, scale:1, duration:0.45, ease:"back.out(1.8)"}}, {L(30.9)});')
    J(f'tl.fromTo("#pan-c0", {{opacity:0, y:-14}}, {{opacity:1, y:0, duration:0.45, ease:"expo.out"}}, {L(32.0)});')
    def fly(i, at, key):
        x0, y0 = XB[key] - 48, R2 + 100
        J(f'tl.to("#pan-c{i}", {{x:{COLX+68-x0:.0f}, y:{COLY[i]-26-y0}, duration:0.65, ease:"power3.inOut"}}, {L(at)});')
    fly(0, 32.85, "pm25")
    J(f'tl.to(["#pan-pct","#pan-kd"], {{opacity:0, duration:0.2}}, {L(32.85)});')
    J(f'tl.to(["#pan-kd"], {{opacity:0, duration:0.01}}, {L(33.5)});')

    def switch(frm, to, at, ip, inx):
        J(f'tl.to(["#pan-tt-{frm}",".pan-lab-{frm}","#pan-r1-{frm}","#pan-r2-{frm}","#pan-kv","#pan-kl","#pan-k2"], {{opacity:0, duration:0.2}}, {L(at)});')
        J(f'tl.fromTo("#pan-tt-{to}", {{opacity:0, x:-12}}, {{opacity:1, x:0, duration:0.45, ease:"expo.out"}}, {L(at+0.2)});')
        J(f'tl.fromTo(".pan-lab-{to}", {{opacity:0}}, {{opacity:0.35, duration:0.3}}, {L(at+0.25)});')
        J(f'tl.to("#pan-tw{ip}", {{opacity:0.35, duration:0.3}}, {L(at)});')
        J(f'tl.to("#pan-tw{inx}", {{opacity:1, duration:0.3}}, {L(at)});')
    def run(key, i, v_at, val):
        band = BANDS[key][0]
        J(f'tl.to("#pan-k1", {{x:{XS[key]-PX0:.0f}, duration:0.6, ease:"power3.inOut"}}, {L(v_at-0.3)});')
        J(f'tl.set("#pan-kv", {{x:{XS[key]-XS["pm25"]:.0f}, innerHTML:"{val}"}}, {L(v_at)});')
        J(f'tl.to("#pan-kv", {{opacity:1, duration:0.25}}, {L(v_at)});')
        J(f'tl.to(["#pan-br1","#pan-br2","#pan-map"], {{x:{(band-2)*PW}, duration:0.45, ease:"power3.inOut"}}, {L(v_at-0.3)});')
        J(f'tl.to(["#pan-r1-{key}","#pan-r2-{key}"], {{opacity:1, duration:0.25}}, {L(v_at+0.1)});')
        J(f'tl.set("#pan-kl", {{x:{XS[key]-XS["pm25"]:.0f}, strokeDashoffset:260}}, {L(v_at+0.2)});')
        J(f'tl.to("#pan-kl", {{opacity:1, strokeDashoffset:0, duration:0.45, ease:"power2.inOut"}}, {L(v_at+0.2)});')
        J(f'tl.set("#pan-k2", {{x:{XB[key]-XB["pm25"]:.0f}, scale:0.4}}, {L(v_at+0.55)});')
        J(f'tl.to("#pan-k2", {{opacity:1, scale:1, duration:0.4, ease:"back.out(1.8)"}}, {L(v_at+0.55)});')
        J(f'tl.fromTo("#pan-c{i}", {{opacity:0, y:-14}}, {{opacity:1, y:0, duration:0.4, ease:"expo.out"}}, {L(v_at+0.75)});')
        fly(i, v_at + 1.25, key)
    switch("pm25", "pm10", 34.56, 0, 1)
    run("pm10", 1, 35.76, 140)
    switch("pm10", "no2", 36.96, 1, 2)
    run("no2", 2, 38.64, 45)
    J(f'tl.to(["#pan-tw0","#pan-tw1","#pan-tw2"], {{opacity:1, duration:0.3}}, {L(39.6)});')
    for i, w in ((1, 40.32), (2, 41.52)):
        J(f'tl.to("#pan-c{i}", {{keyframes:[{{scale:1.2, duration:0.15}},{{scale:1, duration:0.3}}]}}, {L(w)});')
    # hand-off: card + body leave, tiles + chips drop to the cylinder labels
    J(f'tl.to(["#pan-body","#pan-div","#pan-card"], {{opacity:0, duration:0.35, ease:"power2.in"}}, {L(42.35)});')
    for i, x in enumerate(CYLX):
        J(f'tl.to("#pan-t{i}", {{x:{x-COLX}, y:{CYL_LY-COLY[i]}, scale:{CYL_TS}, duration:0.6, ease:"power3.inOut"}}, {L(42.3+0.04*i):.2f});')
        J(f'tl.to("#pan-c{i}", {{opacity:0, duration:0.25}}, {L(42.35)});')
    return scene("pan", css, "\n".join(b), ind(j))

# ================================ cylinders (s6) ================================
CYLX = [760, 960, 1160]
CYL_BASE, CYL_PX, CYL_W = 790, 2.1, 150
CYL_LY, CYL_TS = 892, 0.7
VALS = [149, 127, 56]
def cylinders():
    off = T_CYL
    L = lambda g: round(g - off, 2)
    css = TILE_CSS + f""".chip {{ position:absolute; height:52px; width:96px; border-radius:26px; border:2px solid {INK}; display:flex; align-items:center; justify-content:center;
             font-size:32px; font-weight:700; font-variant-numeric:tabular-nums; }}"""
    b = [f'<div id="cyl-src" class="abs kick" style="left:192px;top:112px;font-size:28px;">Breakpoints: CPCB National Air Quality Index (2014) · readings are illustrative</div>']
    defs = (grad("cyl-gy", YEL[0], YEL[1]) + grad("cyl-gyt", "#FFF3C2", "#FFE27A") + grad("cyl-gg", LGR[0], LGR[1]) + grad("cyl-ggt", "#EDFBD2", "#D3F09A")
            + grad("cyl-gd", "#FFF0B5", "#D8F3FF", False))
    b.append(f'<svg class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible"><defs>{defs}</defs>'
             + "".join(f'<g id="cyl-d{i}" opacity="0">{disc(x, CYL_BASE, 98, "", "", "cyl-gd")}</g>' for i, x in enumerate(CYLX)) + '</svg>')
    for i, (x, v) in enumerate(zip(CYLX, VALS)):
        h = v * CYL_PX
        gid, gt = ("cyl-gy", "cyl-gyt") if i < 2 else ("cyl-gg", "cyl-ggt")
        top = CYL_BASE - h - 30
        # mask box: cylinder rises out of its disc
        b.append(f'<div class="abs" style="left:{x-90}px;top:{top-10:.0f}px;width:180px;height:{h+30+10+26:.0f}px;overflow:hidden;" data-layout-allow-overflow>'
                 f'<svg id="cyl-c{i}" class="abs" width="180" height="{h+70:.0f}" style="left:0;top:0;overflow:visible">'
                 f'<g transform="translate({90-x},{-(top-10):.0f})">{cylinder(x, CYL_BASE, CYL_W, h, gid, gt)}</g></svg></div>')
        b.append(f'<div id="cyl-v{i}" class="chip" style="left:{x-48}px;top:{CYL_BASE-h-112:.0f}px;background:linear-gradient(90deg,{(YEL if i<2 else LGR)[0]},{(YEL if i<2 else LGR)[1]});opacity:0">{v}</div>')
    # labels (tiles from the panel)
    for i, x in enumerate(CYLX):
        b.append(f'<div id="cyl-tl{i}" class="abs tile" style="left:{x-75}px;top:{CYL_LY-75}px;background:linear-gradient(135deg,{G_PAL[i][0]},{G_PAL[i][1]});transform-origin:center;scale:{CYL_TS}"><div class="tin">{POLL[i][1]}</div></div>')
    AVG_Y = CYL_BASE - 111 * CYL_PX
    b.append(f'<svg class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible">'
             f'<line id="cyl-avg" x1="600" y1="{AVG_Y:.0f}" x2="1320" y2="{AVG_Y:.0f}" stroke="{INK}" stroke-width="3" stroke-dasharray="10 9" opacity="0"/>'
             f'<circle id="cyl-ad" cx="600" cy="{AVG_Y:.0f}" r="7" fill="{INK}" opacity="0"/></svg>')
    b.append(f'<div id="cyl-avgl" class="abs" style="left:1340px;top:{AVG_Y-42:.0f}px;width:280px;height:84px;opacity:0">'
             f'<svg class="abs" width="280" height="84" style="left:0;top:0;overflow:visible">{corners(0,0,280,84,18,3)}</svg>'
             f'<div class="abs" style="left:0;top:10px;width:280px;text-align:center;"><div class="kick">mean of the three</div><div class="num" style="font-size:34px;font-weight:600">average ≈ 111</div></div></div>')
    b.append(f'<div id="cyl-x" class="abs" style="left:1330px;top:{AVG_Y-2:.0f}px;width:300px;height:5px;background:#E5484D;transform-origin:left center;"></div>')
    b.append(f'<div id="cyl-aqi" class="abs" style="left:{CYLX[0]-300}px;top:{CYL_BASE-149*CYL_PX-250:.0f}px;width:600px;text-align:center;opacity:0">'
             f'<div class="kick" style="font-size:28px">highest sub-index</div><div class="num" style="font-size:84px;font-weight:700;">AQI = 149</div></div>')
    b.append(f'<div id="cyl-flood" class="abs" style="left:0;top:0;width:1920px;height:1080px;background:linear-gradient(180deg,{YEL[0]},{YEL[1]});'
             f'clip-path:circle(0px at {CYLX[0]}px {CYL_BASE-149*CYL_PX:.0f}px);z-index:40"></div>')
    j = []; J = j.append
    for i in range(3):
        J(f'tl.fromTo("#cyl-d{i}", {{opacity:0}}, {{opacity:1, duration:0.35}}, {0.05+0.06*i:.2f});')
        h = VALS[i] * CYL_PX
        J(f'tl.fromTo("#cyl-c{i}", {{y:{h+40:.0f}}}, {{y:0, duration:0.9, ease:"expo.out"}}, {0.3+0.1*i:.2f});')
        J(f'tl.fromTo("#cyl-v{i}", {{opacity:0, y:12}}, {{opacity:1, y:0, duration:0.4, ease:"expo.out"}}, {0.95+0.1*i:.2f});')
    J(f'tl.fromTo("#cyl-avg", {{opacity:1, strokeDashoffset:720}}, {{opacity:1, strokeDashoffset:0, duration:0.7, ease:"power2.inOut"}}, {L(44.6)});')
    J(f'tl.fromTo("#cyl-ad", {{opacity:1, x:0}}, {{opacity:1, x:720, duration:1.2, ease:"none", repeat:1}}, {L(44.7)});')
    J(f'tl.fromTo("#cyl-avgl", {{opacity:0, scale:0.92}}, {{opacity:1, scale:1, duration:0.4, ease:"expo.out"}}, {L(45.92)});')
    J(f'tl.fromTo("#cyl-x", {{scaleX:0}}, {{scaleX:1, duration:0.3, ease:"power3.out"}}, {L(47.12)});')
    J(f'tl.to(["#cyl-avg","#cyl-avgl","#cyl-x","#cyl-ad"], {{opacity:0.3, duration:0.3}}, {L(47.45)});')
    J(f'tl.to(["#cyl-c1","#cyl-c2","#cyl-v1","#cyl-v2","#cyl-d1","#cyl-d2","#cyl-tl1","#cyl-tl2"], {{opacity:0.35, duration:0.3}}, {L(47.85)});')
    J(f'tl.fromTo("#cyl-aqi", {{opacity:0, y:14}}, {{opacity:1, y:0, duration:0.5, ease:"expo.out"}}, {L(48.0)});')
    J(f'tl.to("#cyl-flood", {{clipPath:"circle(2300px at {CYLX[0]}px {CYL_BASE-149*CYL_PX:.0f}px)", duration:0.6, ease:"power3.in"}}, {L(48.9)});')
    return scene("cyl", css, "\n".join(b), ind(j))

# ================================ gauge (s7) ================================
GC, GR, GW = (960, 690), 380, 70
def arc_pt(deg, r): a = math.radians(deg); return GC[0] + r * math.cos(a), GC[1] - r * math.sin(a)
NEEDLE_DEG = 180 - (2 + 0.485) * 30            # 105.45°: band 3, 48.5% in (bands drawn equal)
def gauge():
    off = T_GAUGE
    L = lambda g: round(g - off, 2)
    css = ""
    defs = "".join(grad(f"gau-g{j}", CAT[j][3], CAT[j][2], False) for j in range(6))
    arcs, labs = [], []
    for j, (name, rng, c, c2) in enumerate(CAT):
        d0, d1 = 180 - j * 30 - 1.2, 180 - (j + 1) * 30 + 1.2
        x0, y0 = arc_pt(d0, GR); x1, y1 = arc_pt(d1, GR)
        ln = math.radians(27.6) * GR
        arcs.append(f'<path id="gau-a{j}" d="M{x0:.1f},{y0:.1f} A{GR},{GR} 0 0 1 {x1:.1f},{y1:.1f}" fill="none" stroke="{c}" stroke-width="{GW}" '
                    f'stroke-dasharray="{ln:.1f}" stroke-dashoffset="{ln:.1f}"/>')
        mx, my = arc_pt(180 - j * 30 - 15, GR + (118 if j in (2, 3) else 92))
        al = "right" if j < 2 else ("left" if j > 3 else "center")
        lx = {"right": mx - 230, "left": mx, "center": mx - 115}[al]
        labs.append(f'<div id="gau-l{j}" class="abs" style="left:{lx:.0f}px;top:{my-30:.0f}px;width:230px;text-align:{al};font-size:28px;line-height:1.15;opacity:0">{name}<div class="kick" style="font-size:26px">{rng}</div></div>')
    outline = (f'<path d="M{arc_pt(180,GR+GW/2)[0]:.1f},{GC[1]} A{GR+GW/2},{GR+GW/2} 0 0 1 {arc_pt(0,GR+GW/2)[0]:.1f},{GC[1]}" fill="none" stroke="{INK}" stroke-width="2.5"/>'
               f'<path d="M{arc_pt(180,GR-GW/2)[0]:.1f},{GC[1]} A{GR-GW/2},{GR-GW/2} 0 0 1 {arc_pt(0,GR-GW/2)[0]:.1f},{GC[1]}" fill="none" stroke="{INK}" stroke-width="2.5"/>')
    b = [f'<div id="gau-ground" class="abs" style="left:0;top:0;width:1920px;height:1080px;background:{GROUND};"></div>',
         '<div id="gau-all" class="abs" style="left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;">',
         f'<svg class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible"><defs>{defs}</defs>'
         f'<g id="gau-ol" opacity="0">{outline}</g>{"".join(arcs)}'
         f'<g id="gau-needle"><line x1="{GC[0]}" y1="{GC[1]}" x2="{GC[0]-GR+60}" y2="{GC[1]}" stroke="{INK}" stroke-width="8" stroke-linecap="round"/></g>'
         f'<circle cx="{GC[0]}" cy="{GC[1]}" r="26" fill="#FFF" stroke="{INK}" stroke-width="4"/></svg>',
         "".join(labs),
         f'<div id="gau-v" class="abs num" style="left:{GC[0]-200}px;top:{GC[1]+40}px;width:400px;text-align:center;font-size:96px;font-weight:700;opacity:0">149</div>',
         f'<div id="gau-cat" class="abs" style="left:{GC[0]-300}px;top:{GC[1]+150}px;width:600px;text-align:center;font-size:36px;opacity:0">Moderately polluted</div>',
         '</div>',
         f'<div id="gau-prom" class="abs" style="left:1430px;top:{GC[1]+40}px;width:300px;height:110px;opacity:0">'
         f'<svg class="abs" width="300" height="110" style="left:0;top:0;overflow:visible">{corners(0,0,300,110,20,3)}</svg>'
         f'<div class="abs" style="left:0;top:14px;width:300px;text-align:center;"><div class="kick" style="font-size:26px">Prominent pollutant</div><div class="num" style="font-size:44px;font-weight:600">PM2.5</div></div></div>',
         f'<div id="gau-src" class="abs kick" style="left:192px;top:112px;font-size:28px;opacity:0">Categories: CPCB National Air Quality Index (2014) · segments drawn equal</div>',
         f'<div id="gau-flood" class="abs" style="left:0;top:0;width:1920px;height:1080px;background:linear-gradient(180deg,{YEL[0]},{YEL[1]});"></div>']
    j = []; J = j.append
    J(f'tl.fromTo("#gau-flood", {{clipPath:"circle(1300px at {GC[0]}px {GC[1]}px)"}}, {{clipPath:"circle(26px at {GC[0]}px {GC[1]}px)", duration:0.75, ease:"power3.inOut"}}, 0);')
    J(f'tl.set("#gau-flood", {{opacity:0}}, 0.76);')
    J(f'tl.fromTo("#gau-ol", {{opacity:0}}, {{opacity:1, duration:0.3}}, 0.5);')
    for jx in range(6):
        J(f'tl.to("#gau-a{jx}", {{strokeDashoffset:0, duration:0.35, ease:"power2.out"}}, {0.55+0.08*jx:.2f});')
        J(f'tl.fromTo("#gau-l{jx}", {{opacity:0}}, {{opacity:1, duration:0.3}}, {0.75+0.06*jx:.2f});')
    J(f'tl.fromTo("#gau-needle", {{rotation:0, svgOrigin:"{GC[0]} {GC[1]}"}}, {{rotation:{180-NEEDLE_DEG:.1f}, svgOrigin:"{GC[0]} {GC[1]}", duration:1.0, ease:"back.out(1.3)"}}, 0.9);')
    J(f'tl.fromTo("#gau-v", {{opacity:0, y:12}}, {{opacity:1, y:0, duration:0.5, ease:"expo.out"}}, 1.1);')
    J(f'tl.fromTo("#gau-src", {{opacity:0}}, {{opacity:1, duration:0.4}}, 1.0);')
    J(f'tl.to([{",".join(f"\"#gau-a{k}\",\"#gau-l{k}\"" for k in range(6) if k != 2)}], {{opacity:0.3, duration:0.3}}, {L(51.04)});')
    J(f'tl.fromTo("#gau-cat", {{opacity:0, y:10}}, {{opacity:1, y:0, duration:0.45, ease:"expo.out"}}, {L(51.04)});')
    J(f'tl.fromTo("#gau-prom", {{opacity:0, scale:0.9}}, {{opacity:1, scale:1, duration:0.45, ease:"expo.out"}}, {L(52.48)});')
    # pull back: the gauge shrinks into the phone's mini dial, ground dissolves into the station scene
    J(f'tl.to(["#gau-prom","#gau-src","#gau-cat","#gau-v",{",".join(f"\"#gau-l{k}\"" for k in range(6))}], {{opacity:0, duration:0.25, ease:"power2.in"}}, 5.5);')
    sc = 0.184
    tx, ty = 1266 + 160 - sc * GC[0], 170 + 480 + 100 - sc * GC[1]
    J(f'tl.to("#gau-all", {{x:{tx:.0f}, y:{ty:.0f}, scale:{sc}, duration:0.85, ease:"power3.inOut"}}, 5.55);')
    J(f'tl.to("#gau-ground", {{opacity:0, duration:0.6, ease:"power2.inOut"}}, 5.7);')
    J(f'tl.to("#gau-all", {{opacity:0, duration:0.15}}, 6.42);')
    return scene("gau", css, "\n".join(b), ind(j))

# ================================ outro (s8) ================================
def outro():
    off = T_OUTRO
    L = lambda g: round(g - off, 2)
    css = ".w { display:inline-block; }"
    l1 = ["AQI", "=", "your", "worst", "pollutant"]
    l2 = ["not", "your", "average", "air"]
    w1 = "".join(f'<span id="out-a{i}" class="w" style="opacity:0">{w}&nbsp;</span>' for i, w in enumerate(l1))
    w2 = "".join(f'<span id="out-b{i}" class="w" style="opacity:0">{w}&nbsp;</span>' for i, w in enumerate(l2))
    body = f"""
    <svg class="abs" width="1920" height="1080" style="left:0;top:0;overflow:visible">{skyline("out")}{monitor_svg("out")}</svg>
    <div class="abs" style="left:{MON[0]-200}px;top:800px;width:400px;text-align:center;"><div class="kick">Air quality</div><div class="name">Monitoring station</div></div>
    <div class="abs" style="left:192px;top:170px;font-size:70px;font-weight:600;line-height:1.1;width:1040px;letter-spacing:-0.02em;">{w1}</div>
    <div class="abs" style="left:192px;top:254px;font-size:70px;font-weight:400;line-height:1.1;width:1040px;color:{INK2};letter-spacing:-0.02em;">{w2}</div>
    {phone("out", final=True)}
    """
    j = []; J = j.append
    J(f'tl.fromTo("#out-mini", {{opacity:0}}, {{opacity:1, duration:0.2}}, 1.0);')
    for i, w in enumerate([56.27, 56.6, 57.15, 57.31, 57.55]):
        J(f'tl.fromTo("#out-a{i}", {{opacity:0, y:14}}, {{opacity:1, y:0, duration:0.35, ease:"expo.out"}}, {L(w)});')
    for i, w in enumerate([58.35, 58.51, 58.67, 59.23]):
        J(f'tl.fromTo("#out-b{i}", {{opacity:0, y:14}}, {{opacity:1, y:0, duration:0.35, ease:"expo.out"}}, {L(w)});')
    return scene("out", css, body, ind(j))

# ================================ captions ================================
FIX = {"subindex": "sub-index", "meter.": "metre.", "11,": "111,"}
def captions():
    d = json.load(open(f"{ROOT}/assets/transcript.json"))
    words = d if isinstance(d, list) else d["words"]
    groups, cur = [], []
    for i, w in enumerate(words):
        text = FIX.get(w["text"], w["text"])
        cur.append({**w, "text": text})
        nxt = words[i + 1] if i + 1 < len(words) else None
        if text[-1] in ".,?!" or len(cur) >= 5 or nxt is None or nxt["start"] - w["end"] > 0.15:
            groups.append(cur); cur = []
    css = f""".cg {{ position:absolute; left:0; width:1920px; top:956px; text-align:center; font-size:38px; font-weight:500; color:{INK};
               text-shadow: 0 0 10px {GROUND}, 0 0 4px {GROUND}; }}"""
    b, j = [], []
    for gi, g in enumerate(groups):
        st, en = max(0.1, g[0]["start"] - 0.05), g[-1]["end"] + 0.1
        if gi + 1 < len(groups): en = min(en, groups[gi + 1][0]["start"] - 0.06)
        txt = " ".join(w["text"].rstrip(",.") if k == len(g) - 1 else w["text"] for k, w in enumerate(g))
        b.append(f'<div id="cap-g{gi}" class="cg" style="opacity:0">{txt}</div>')
        j.append(f'tl.fromTo("#cap-g{gi}", {{opacity:0}}, {{opacity:1, duration:0.1}}, {st:.2f});')
        j.append(f'tl.to("#cap-g{gi}", {{opacity:0, duration:0.1, ease:"power2.in"}}, {en-0.1:.2f});')
        j.append(f'tl.set("#cap-g{gi}", {{opacity:0, visibility:"hidden"}}, {en:.2f});')
    return scene("captions", css, "\n".join(b), ind(j))

# ================================ index ================================
def host(cid, start, end, track, kind="graphics", z=1):
    return (f'      <div id="{cid}" data-composition-id="{cid}" data-composition-src="compositions/{cid}.html" '
            f'data-start="{start:.2f}" data-duration="{end-start:.2f}" data-track-index="{track}" data-track-kind="{kind}" '
            f'data-width="1920" data-height="1080" style="z-index:{z}"></div>')

def index():
    hosts = "\n".join([
        host("hook", 0, T_POLL, 1),
        host("poll", T_POLL, T_PANEL, 2),
        host("pan", T_PANEL, T_CYL, 3),
        host("cyl", T_CYL, T_GAUGE, 4),
        host("out", T_OUTRO, T_END, 5, z=1),
        host("gau", T_GAUGE, T_OUTRO + 1.1, 6, z=2),
        host("captions", 0, T_END, 8, kind="captions", z=10),
    ])
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin:0; padding:0; box-sizing:border-box; }}
      html, body {{ margin:0; width:1920px; height:1080px; overflow:hidden; background:{GROUND}; }}
      #ground {{ position:absolute; inset:0; background:{GROUND}; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{T_END:.2f}" data-width="1920" data-height="1080">
      <div id="ground"></div>
{hosts}
      <audio id="vo" src="assets/narration.wav" data-start="0" data-duration="{T_END:.2f}" data-track-index="7"></audio>
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
"""

for name, fn in (("hook", hook), ("poll", pollutants), ("pan", panel), ("cyl", cylinders), ("gau", gauge), ("out", outro), ("captions", captions)):
    open(f"{ROOT}/compositions/{name}.html", "w").write(fn())
open(f"{ROOT}/index.html", "w").write(index())
print("built", T_END)
