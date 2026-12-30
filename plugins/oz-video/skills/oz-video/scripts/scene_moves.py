"""Scene changes and entrances for any style of a TSVG gen.py (rules and timings: references/motion.md, Scene changes).
Times are video seconds: draw the pictures in document(backdrop_xml=...). Colours and stroke are arguments: pass the
film's own. Tooling, not a layout: what happens and where stays yours.

    from tsvg_helpers import *; from scene_moves import *
    world = next_scene + flood(end_card, 12.35, 960, 470) + page_tear(outgoing, 6.55)
Worked example in the 2D flat style: examples/scene-changes/gen.py"""
import os, shutil
from tsvg_helpers import *

def tear_sound(project="."):
    """Copy the quiet paper sound into the film; returns its <assets> line (id "tear", play it at vol 0.16)."""
    os.makedirs(f"{project}/assets/sfx", exist_ok=True)
    shutil.copy(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "tsvg", "sfx", "tear.wav"), f"{project}/assets/sfx/")
    return '<asset id="tear" src="assets/sfx/tear.wav"/>'

def pop(t, kids, cx, cy, s0=.8, over=1.05, rot0=0, d=.33, **a):
    """Enter in 0.33 s: 80% -> 105% -> 100%. kids are drawn around (0, 0). Big cards: over=1.03."""
    s = Pr(s0).ft(t, d*.55, s0, over, "sine.inOut").to(t + d*.55, d*.45, 1, "sine.inOut")
    return el("group", kids, x=cx, y=cy, scale=s, rot=Pr(rot0).ft(t, d, rot0, 0, "power2.out"), when=f"=T>={f3(t)}", **a)

def say(t, s, x, y, size=64, key=False, out=None, align="left", fill="#293B4B"):
    """One key phrase on its word: rises 26 px out of a 10 px blur in 0.28 s, then stays still. key=True: the one word
    that carries the meaning (bold; give it 1.5-2.6x the plain size and the focus colour)."""
    o = Pr(0).ft(t, .28, 0, 1, "power2.out")
    if out: o.to(out, .12, 0, "none")
    return el("text", x=x, y=Pr(y+26).ft(t, .28, y+26, y, "power2.out"), text=s, size=size, fill=fill, align=align, opacity=o, weight=800 if key else 600,
              ls=-size*.025, blur=Pr(10).ft(t, .28, 10, 0, "power2.out"), when=f"=T>={f3(t)}" + (f"&&T<{f3(out+.12)}" if out else ""))

def push(kids, t0, t1, s=1.035, cx=960, cy=540):
    """The one slow camera push of a shot."""
    return el("group", [el("group", kids, x=-cx, y=-cy)], x=cx, y=cy, scale=Pr(1).ft(t0, t1-t0, 1, s, "sine.inOut"))

# ---------------------------------------------------------------- scene changes
def page_tear(outgoing, t, curl=.30, sweep=.55, back="#C2C9CF", ink="#293B4B", sw=2.5):
    """The whole outgoing scene is a page: its bottom-right corner curls (0.30 s), then it is torn off to the top left
    (0.55 s). Draw it LAST, above the next scene, which must already be complete underneath. Put the logo in both."""
    nx, ny, B = .80, .60, 4000; top = 1920*nx + 1080*ny       # the fold line is nx*x + ny*y = c
    c = expr(Pr(top+10).ft(t, curl, top+10, top-330, "sine.inOut").to(t+curl, sweep, -60, "power2.in"))
    pt = lambda a, b: f"str(({c})*{nx}+({a}))+' '+str(({c})*{ny}+({b}))"
    keep = clip(el("path", d="='M'+" + "+' L'+".join([pt(-ny*B, nx*B), pt(ny*B, -nx*B), pt(ny*B-nx*B, -nx*B-ny*B), pt(-ny*B-nx*B, nx*B-ny*B)]) + "+' Z'"))
    def mirror(x, y, o):
        d = f"2*({x*nx+y*ny:.2f}-({c}))"; return f"str({x+o}-({d})*{nx})+' '+str({y+o}-({d})*{ny})"
    flap = lambda o=0: "='M'+" + "+' L'+".join(mirror(x, y, o) for x, y in [(0, 0), (1920, 0), (1920, 1080), (0, 1080)]) + "+' Z'"
    e = lambda k, n, s: f"=({c})*{n}-26*{n}{s}"
    fold = el("line", x1=e(0, nx, f"-{ny*B}"), y1=e(0, ny, f"+{nx*B}"), x2=e(0, nx, f"+{ny*B}"), y2=e(0, ny, f"-{nx*B}"), stroke="#DDE1E5", sw=22)
    return el("group", [el("group", outgoing, clip=keep),
        el("group", [el("path", d=flap(-22), fill="#121C25", opacity=.35), el("path", d=flap(), fill=back, stroke=ink, sw=sw), fold], clip=keep, when=f"=T>={t}")],
        when=f"=T<{f3(t+curl+sweep)}")

def grow(kids, t, frm, to, s0=.3, d=.5, **a):
    """An object of this shot becomes the next shot: kids (around 0, 0) travel frm -> to while growing s0 -> 1 in 0.5 s."""
    m = lambda p, q: Pr(p).ft(t, d, p, q, "power2.inOut")
    return el("group", kids, x=m(frm[0], to[0]), y=m(frm[1], to[1]), scale=m(s0, 1), when=f"=T>={f3(t)}", **a)

def split(whole, t, w, h, inside, lift=168, tilt=(-4, 2), ink="#293B4B", sw=2.5):
    """A card (whole = its drawing, w x h around 0, 0) opens along its middle in 0.44 s; `inside` comes up in the gap.
    Check that the lifted lid stays inside the frame."""
    def half(top):
        cut = clip(el("rect", x=-w/2-10, y=-h/2-10 if top else 0, w=w+40, h=h/2+(10 if top else 40)))
        return el("group", [el("group", whole, clip=cut), el("line", x1=-w/2, y1=0, x2=w/2, y2=0, stroke=ink, sw=sw)],
                  y=Pr(0).ft(t, .44, 0, -lift if top else lift, "power2.out"), rot=Pr(0).ft(t, .44, 0, tilt[0 if top else 1], "power2.out"))
    core = el("group", inside, scale=Pr(.85).ft(t+.06, .33, .85, 1, "power2.out"), opacity=Pr(0).ft(t, .08, 0, 1, "none"))
    return [el("group", whole, when=f"=T<{f3(t)}"), el("group", [core, half(False), half(True)], when=f"=T>={f3(t)}")]

def flood(kids, t, cx, cy, rx=66, ry=74, d=.6):
    """The next scene comes through a hole (a zero, a lens, a button) at (cx, cy) and fills the frame in 0.6 s."""
    c = clip(el("ellipse", x=cx, y=cy, rx=Pr(rx).ft(t, d, rx, 1500, "power2.in"), ry=Pr(ry).ft(t, d, ry, 1500, "power2.in")))
    return el("group", [el("group", kids, clip=c)], when=f"=T>={f3(t)}")

# ---------------------------------------------------------------- collage (mixed media, Vox)
def sticker(src, dst, scale=2.4, edge=13):
    """A photo with transparency -> a sticker: specks inside the silhouette filled, white edge added. Never crops it."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.open(src).convert("RGBA"); A = np.array(im.split()[3])
    pad = Image.fromarray(np.pad((A > 60) * 255, 1).astype("uint8")).copy(); ImageDraw.floodfill(pad, (0, 0), 128)
    out = np.array(pad)[1:-1, 1:-1] == 128                      # outside the silhouette
    near = np.array(Image.fromarray((out * 255).astype("uint8")).filter(ImageFilter.MaxFilter(5))) > 0
    if near.all() or not out.any(): raise ValueError(f"{src}: no cut-out found (needs a transparent background)")
    rgb = np.array(im.convert("RGB")); med = np.array(Image.fromarray(rgb).filter(ImageFilter.MedianFilter(9)))
    fix = ~near & (A < 250); rgb[fix] = med[fix]; im = Image.fromarray(np.dstack([rgb, np.where(near, A, 255)]).astype("uint8"), "RGBA")
    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS); p = edge * 3
    c = Image.new("RGBA", (im.width + 2 * p, im.height + 2 * p)); c.paste(im, (p, p), im)
    m = c.split()[3].point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.GaussianBlur(edge)).point(lambda v: 255 if v > 14 else 0).filter(ImageFilter.GaussianBlur(1.6))
    o = Image.new("RGBA", c.size, (255, 255, 255, 0)); o.putalpha(m); o.alpha_composite(c); o.save(dst); return o.size
