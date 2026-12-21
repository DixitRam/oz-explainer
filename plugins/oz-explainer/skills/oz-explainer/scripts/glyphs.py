"""Renderer for the 2D flat (AWS) drawing language + 8 example drawings. NOT an icon library:
draw what your film needs with the rules in references/drawing.md, add it to GLYPHS, and glyph()
gives it the style's stroke, gradient and scaling automatically.

    from glyphs import defs, glyph, GLYPHS, sheet
    GLYPHS["truck"] = [("rect", 'x="8" y="34" width="54" height="36" rx="5"', "body"),
                       ("path", 'd="M62 44 H80 L90 58 V70 H62 Z"', "fill"),
                       ("circle", 'cx="28" cy="74" r="8"', "fill"), ("circle", 'cx="74" cy="74" r="8"', "fill")]
    svg = f'<svg viewBox="0 0 1920 1080">{defs()}{glyph("truck", 900, 400, 180, grad="g-teal", gid="truck")}</svg>'

A drawing is a list of (tag, attrs, role) in a 100x100 box. Roles: "body" = gradient fill (or white),
"fill" = white, "line" = stroke only, "ink" = solid ink (dots, LEDs).
glyph(name, cx, cy, size, grad=None, ink="#232F3E", sw=2.5, gid=None) -> '<g>' centred on (cx, cy).
Stroke stays `sw` px on screen at any size. Animate the wrapper (gid), never the paths inside.

Check new drawings beside the examples:  sheet(["truck", "contract"]) -> SVG string, or
    python3 glyphs.py my_drawings.py > sheet.svg   (my_drawings.py adds entries to GLYPHS)
"""

GRADS = {  # AWS-like soft pairs (top -> bottom)
    "g-blue": ("#56C7F4", "#A9B4FA"), "g-teal": ("#56C7F4", "#2FE39A"), "g-green": ("#2FE39A", "#A8F0C8"),
    "g-orange": ("#FFB35C", "#F784B5"), "g-lilac": ("#B9A7F5", "#F5A9D8"), "g-yellow": ("#FFE27A", "#F2B800"),
}

def defs(extra=None):
    g = dict(GRADS, **(extra or {}))
    stops = "".join(f'<linearGradient id="{k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/>'
                    f'<stop offset="1" stop-color="{b}"/></linearGradient>' for k, (a, b) in g.items())
    return f"<defs>{stops}</defs>"

# Each glyph: list of (tag, attrs, role) in a 100x100 box. role "body" gets the gradient fill,
# "fill" gets white, "line" gets no fill, "ink" is filled with ink.
_B, _F, _L, _I = "body", "fill", "line", "ink"

EXAMPLES = {  # style anchors, not a library: draw what your film needs in the same language
    "device":   [("rect", 'x="22" y="24" width="56" height="62" rx="8"', _B), ("rect", 'x="32" y="36" width="36" height="20" rx="3"', _F),
                 ("line", 'x1="50" y1="24" x2="50" y2="10"', _L), ("circle", 'cx="50" cy="9" r="3"', _I),
                 ("circle", 'cx="38" cy="72" r="3.5"', _I), ("circle", 'cx="50" cy="72" r="3.5"', _I), ("circle", 'cx="62" cy="72" r="3.5"', _I)],
    "server":   [("rect", 'x="20" y="16" width="60" height="20" rx="4"', _B), ("rect", 'x="20" y="40" width="60" height="20" rx="4"', _B),
                 ("rect", 'x="20" y="64" width="60" height="20" rx="4"', _B), ("circle", 'cx="32" cy="26" r="3"', _I), ("circle", 'cx="32" cy="50" r="3"', _I),
                 ("circle", 'cx="32" cy="74" r="3"', _I), ("line", 'x1="56" y1="26" x2="70" y2="26"', _L), ("line", 'x1="56" y1="50" x2="70" y2="50"', _L), ("line", 'x1="56" y1="74" x2="70" y2="74"', _L)],
    "database": [("path", 'd="M24 24 V76 A26 9 0 0 0 76 76 V24"', _B), ("ellipse", 'cx="50" cy="24" rx="26" ry="9"', _F),
                 ("path", 'd="M24 42 A26 9 0 0 0 76 42 M24 59 A26 9 0 0 0 76 59"', _L)],
    "cloud":    [("path", 'd="M28 74 A16 16 0 0 1 26 42 A20 20 0 0 1 64 34 A16 16 0 0 1 76 74 Z"', _B)],
    "key":      [("circle", 'cx="32" cy="50" r="16"', _B), ("circle", 'cx="32" cy="50" r="5"', _F), ("path", 'd="M48 50 H84 M72 50 V62 M80 50 V58"', _L)],
    "person":   [("circle", 'cx="50" cy="30" r="14"', _B), ("path", 'd="M24 86 C24 64 36 54 50 54 C64 54 76 64 76 86 Z"', _B)],
    "document": [("path", 'd="M26 12 H62 L76 26 V88 H26 Z"', _F), ("path", 'd="M62 12 V26 H76"', _L), ("rect", 'x="34" y="38" width="34" height="8" rx="2"', _B),
                 ("line", 'x1="34" y1="56" x2="68" y2="56"', _L), ("line", 'x1="34" y1="66" x2="68" y2="66"', _L), ("line", 'x1="34" y1="76" x2="56" y2="76"', _L)],
    "camera":   [("rect", 'x="14" y="30" width="58" height="34" rx="6"', _B), ("circle", 'cx="60" cy="47" r="9"', _F), ("circle", 'cx="60" cy="47" r="3"', _I),
                 ("path", 'd="M72 40 L86 34 V60 L72 54"', _L), ("path", 'd="M36 64 V84 M24 86 H48"', _L)],
}
GLYPHS = dict(EXAMPLES)  # add your own: GLYPHS["truck"] = [...]

def glyph(name, cx, cy, size, grad=None, ink="#232F3E", sw=2.5, gid=None, fill="#FFFFFF"):
    k = size / 100.0
    parts = []
    for tag, attrs, role in GLYPHS[name]:
        f = {"body": f"url(#{grad})" if grad else fill, "fill": fill, "line": "none", "ink": ink}[role]
        parts.append(f'<{tag} {attrs} fill="{f}" stroke="{ink}" stroke-width="{sw}" stroke-linejoin="round" '
                     f'stroke-linecap="round" vector-effect="non-scaling-stroke"/>')
    idattr = f' id="{gid}"' if gid else ""
    return f'<g{idattr} transform="translate({cx - size / 2:.1f},{cy - size / 2:.1f}) scale({k:.4f})">{"".join(parts)}</g>'

def sheet(new=(), with_examples=3, size=130):
    """Preview sheet: your new drawings first, then `with_examples` examples to compare against."""
    names = list(new) + [n for n in EXAMPLES if n not in new][:with_examples if new else len(EXAMPLES)]
    cols = min(6, max(1, len(names))); g = list(GRADS); cells = []
    for i, n in enumerate(names):
        x, y = 140 + (i % cols) * 240, 140 + (i // cols) * 230
        cells.append(glyph(n, x, y, size, grad=g[i % len(g)]))
        cells.append(f'<text x="{x}" y="{y + 100}" font-family="Inter, sans-serif" font-size="24" fill="#6B7785" text-anchor="middle">{n}{" (example)" if n in EXAMPLES and n not in new else ""}</text>')
    w, h = 40 + cols * 240, 140 + ((len(names) - 1) // cols + 1) * 230
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}">{defs()}'
            f'<rect width="100%" height="100%" fill="#FBF7EA"/>{"".join(cells)}</svg>')

if __name__ == "__main__":
    import runpy, sys
    before = set(GLYPHS)
    for f in sys.argv[1:]:
        runpy.run_path(f, init_globals={"GLYPHS": GLYPHS})
    print(sheet([n for n in GLYPHS if n not in before]))
