"""Worked example: the four scene changes and the key-phrase rule in the 2D flat style (16 s). In a new folder: copy this
file, put script.tsv in assets/vo/, then  OZ_SKILL=<skill> ; python3 $OZ_SKILL/scripts/join_narration.py . ;
bash $OZ_SKILL/scripts/tsvg_build.sh scene-changes"""
import json, os, shutil, subprocess, sys
R = os.environ.get("OZ_SKILL") or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, R + "/scripts")
from hf_helpers import Project
from tsvg_helpers import *
from scene_moves import *
for d in ("fonts", "assets/logo"): os.makedirs(d, exist_ok=True)
for v in ("light", "dark"): shutil.copy(f"{R}/themes/oizom/logo/oizom-horizontal-on-{v}.png", "assets/logo/")
shutil.copy(f"{R}/themes/oizom/fonts/Montserrat.ttf", "fonts/"); shutil.copy(f"{R}/themes/oizom/products/polludrone.png", "assets/")
C = Project(".").cue
INK, GRAY, WHITE, TEAL, TEAL_T, YEL, MUTE = "#293B4B", "#EBECEE", "#FFFFFF", "#3CBFC6", "#1B8E95", "#FFD15C", "#5C6F7E"
END, PEEL, FLOOD, SW = 16.0, 6.55, 12.35, 2.5
SRC = "Readings illustrative. Source: Oizom Onsite Calibration Manual Rev 3.0, p. 3–4"
logo = lambda dark, **a: el("image", src="lg_d" if dark else "lg_l", x=1604, y=54, w=220, h=65, fit="contain", **a)
card = lambda w, h, **a: el("rect", x=-w/2, y=-h/2, w=w, h=h, r=16, **{**dict(fill=WHITE, stroke=INK, sw=SW), **a})
def ground(dark):
    return [el("rect", w=1920, h=1080, fill=INK if dark else GRAY), el("path", d=" ".join(f"M{x} 0V1080" for x in range(60, 1920, 60)) + " " + " ".join(f"M0 {y}H1920" for y in range(60, 1080, 60)), stroke="#FFFFFF12" if dark else "#293B4B0D", sw=1)]

# ---- 1. three causes push the zero away (dark page)
make, drift = C("make"), C("drift.")
W, H = 620, 340
def reading(value, live=False, ground=WHITE, band=YEL):
    return [card(W, H, fill=ground), el("path", d=f"M{-W/2} {-H/2+64} V{-H/2+16} Q{-W/2} {-H/2} {-W/2+16} {-H/2} H{W/2-16} Q{W/2} {-H/2} {W/2} {-H/2+16} V{-H/2+64} Z", fill=band, stroke=INK, sw=SW),
            text(-W/2+28, -H/2+33, "Reads in clean air", 30, 600, INK), text(70, 34, value, 200, 800, INK, align="right", live=live), text(104, 74, "ppb", 46, 500, MUTE)]
thermo = el("group", [el("rect", x=-10, y=-40, w=20, h=58, r=10, fill=WHITE, stroke=INK, sw=SW), el("circle", y=26, r=17, fill="#E07A5F", stroke=INK, sw=SW), el("rect", x=-4, y=Pr(8).ft(C("heat")+.2, .8, 8, -28, "power2.out"), w=8, h=f"=24-({expr(Pr(8).ft(C('heat')+.2, .8, 8, -28, 'power2.out'))})", fill="#E07A5F")])
drop = el("path", d="M0 -42 C18 -14 30 0 30 16 A30 30 0 0 1 -30 16 C-30 0 -18 -14 0 -42 Z", fill=TEAL, stroke=INK, sw=SW)
gas = el("group", [el("circle", x=x, y=y, r=r, fill=f, stroke=INK, sw=SW) for x, y, r, f in [(-20, -12, 16, YEL), (4, 8, 10, WHITE), (24, -14, 14, "#AEB7BF"), (-8, 28, 11, YEL)]])
A = ground(True); links = []
for i, (w, name, art) in enumerate([("heat", "Heat", thermo), ("humidity", "Humidity", drop), ("exposure", "Exposure", gas)]):
    t, y = C(w), 270 + i*210
    links.append(el("path", d=f"M880 {y} C980 {y} 990 400 1096 400", stroke=YEL, sw=3, dash=flow(t+.2, 90), opacity=reveal(t+.2, .25)))
    A.append(pop(t, [card(330, 150), el("group", [art], x=-105), text(-52, 0, name, 38, 600, INK)], 710, y))
A += links + [el("image", src="dev", x=112, y=238, w=378, h=480, fit="contain")]
A.append(el("group", reading(f"=str(round(({expr(Pr(0).ft(make, .7, 0, 40, 'power2.out'))})))", live=True), x=1410, y=400, scale=Pr(1).ft(C("zero."), .18, 1, 1.05, "sine.inOut").to(C("zero.")+.18, .16, 1, "sine.inOut")))
A += [say(make, "make it", 1100, 660, 60, fill=WHITE), say(drift, "drift", 1096, 768, 132, key=True, fill=YEL)]
A = [push(A[1:], 0, PEEL+.8, 1.02)]; A = ground(True)[:1] + A + [text(96, 1036, SRC, 20, 500, "#AEB7BF"), logo(True)]

# ---- 2. twelve months; the twelfth is the one that matters
OPEN, TW, TH, G = C("we")+.62, 200, 180, 24
at = lambda i: (112+(i % 4)*(TW+G)+TW/2, 200+(i//4)*(TH+G)+TH/2)
B = ground(False)
for i in range(12):
    tk, last = C("every")+.08+i*.075, i == 11
    k = [card(TW, TH), card(TW, TH, fill=YEL if last else "#C5EAEC", opacity=Pr(0).ft(tk, .12, 0, 1, "none")), text(0, 0, str(i+1), 84, 700, INK, align="center")]
    B.append(el("group", k, x=at(i)[0], y=at(i)[1], opacity=Pr(1).ft(OPEN, .2, 1, 0, "none"), scale=Pr(1).ft(C("we"), .18, 1, 1.1, "sine.inOut").to(C("we")+.18, .18, 1.04, "sine.inOut") if last else 1))
B += [say(C("every"), "every", 1100, 410, 56, fill=INK, out=C("we")-.04), say(C("twelve"), "twelve months", 1097, 498, 88, key=True, fill=TEAL_T, out=C("we")-.04),
      say(C("we"), "we", 1100, 400, 56, fill=INK, out=OPEN+.1), say(C("reset"), "reset it", 1096, 506, 128, key=True, fill=TEAL_T, out=OPEN+.1)]

# ---- 3. that month becomes the reading; clean air opens it; zero is inside
inn = C("in,"); back = C("zero", after=inn+.4); X, Y = 960, 450
zero = [card(W-50, 236, fill=TEAL), el("ellipse", rx=70, ry=80, fill="none", stroke=WHITE, sw=36), el("ellipse", rx=52, ry=62, fill=INK), text(150, 56, "ppb", 46, 500, WHITE)]
air = [el("circle", x=f"=lerp(-960,-40,fract((T-{f3(inn-.5)})/0.9+{i/12:.3f}))", y=f"={(-1)**i*(i%5)*9}+sin(T*5+{i})*5", r=6+i%3*2, fill=TEAL, opacity=Pr(0).ft(inn-.45, .2, 0, 1, "none").to(FLOOD-.5, .3, 0, "none")) for i in range(12)]
D = [grow([el("group", air, when=f"=T>={f3(inn-.5)}")] + split(reading("40"), inn, W, H, zero, lift=150), OPEN, at(11), (X, Y)),
     say(C("Clean", after=OPEN), "Clean air in,", 112, 330, 60),
     say(back, "zero back to", 1370, 560, 60), say(C("zero.", after=back+.8), "zero", 1366, 664, 132, key=True, fill=TEAL_T)]

# ---- 4. through the hole of the zero into the end card
E = [flood(ground(True), FLOOD, X, Y, 52, 62), el("image", src="lg_d", x=1090, y=430, w=610, h=180, fit="contain", opacity=reveal(FLOOD+.5, .3)),
     say(FLOOD+.45, "Every twelve months,", 200, 440, 60, fill=WHITE), say(FLOOD+.75, "zero it.", 196, 552, 144, key=True, fill=WHITE)]
gone = f"=T<{FLOOD+.62:.2f}"
world = "".join(B) + el("group", D + [text(96, 1036, SRC, 20, 500, MUTE), logo(False)], when=gone) + el("group", E, when=f"=T>={FLOOD}") + page_tear(A, PEEL)

# bottom captions rest while the same words are a key phrase in the picture
caps = json.loads(subprocess.run([sys.executable, f"{R}/scripts/captions.py", "assets/transcript.json"], capture_output=True, text=True, check=True).stdout)
caps = [g for g in caps if g["start"] < make-.2]
sfx = [(C("heat"), "pop", .13), (C("humidity"), "pop", .12), (C("exposure"), "pop", .13), (PEEL+.22, "tear", .16), (inn, "whoosh", .12)]
S = f"{R}/scripts/vendor/tsvg/libs/_shared/audio"; assets = tear_sound() + '<asset id="dev" src="assets/polludrone.png"/><asset id="lg_l" src="assets/logo/oizom-horizontal-on-light.png"/><asset id="lg_d" src="assets/logo/oizom-horizontal-on-dark.png"/>'
for n in ("pop", "whoosh"): shutil.copy(f"{S}/{n}.m4a", "assets/sfx/"); assets += f'<asset id="{n}" src="assets/sfx/{n}.m4a"/>'
cuts = [0, PEEL+.5, OPEN, FLOOD+.3, END]
xml = "\n".join(f'<scene id="s{i+1}" dur="{b-a:.2f}">' + "".join(f'<sfx at="{t-a:.2f}" src="{s}" vol="{v}"/>' for t, s, v in sfx if a <= t < b) + "</scene>" for i, (a, b) in enumerate(zip(cuts, cuts[1:])))
open("film.tsvg", "w").write(finalize(document("When zero moves", xml, overlay_xml="".join(captions_overlay(caps, dark=[(0, PEEL)])), backdrop_xml=world, extra_assets=assets, imports=())))
