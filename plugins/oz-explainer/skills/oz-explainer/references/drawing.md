# Drawing what the film needs

The skill ships **rules and a renderer, not an icon library**. Every topic needs different things: a broker, a camera, a truck, a contract. Draw them yourself, from the rules for the chosen style, so they all look like one set.

## First: should this be drawn at all?
| The thing | Do |
|---|---|
| A real Oizom product, a real logo, a real app screen, a real site or person | **Never draw it.** Use the real photo, file or screenshot (`media.md`). Missing → ask; in no-stops mode use a neutral generic shape labelled with the product's name and list it under ASSUMPTIONS. |
| A generic object or concept (server, database, key, folder, truck, "a customer") | Draw it with the rules below. |
| A chart, map or diagram of real data | Build it from the data (`FACTS.md`), never by eye. |

## The workflow for any missing drawing
1. **List what the storyboard needs** (in `SPEC.md`, per shot). Reuse a drawing whenever the same thing comes back: one "server" all film long.
2. **Draw each one in code** with the style's renderer (2D flat: `glyph()` in `scripts/glyphs.py`; other styles: a small `draw_x()` function in `build.py` following the rules below).
3. **Make a sheet:** render every new drawing next to 3 drawings of the same style (or, for a style with no examples yet, next to each other: they must read as one set) at the size it will appear. 2D flat: put your drawings in `my_drawings.py` (`GLYPHS["truck"] = [...]`), then `python3 <skill>/scripts/glyphs.py my_drawings.py > assets/sheet.svg && magick assets/sheet.svg assets/sheet.png`. Other styles: a HyperFrames snapshot of a scratch composition with the drawings in a row.
4. **Look at the sheet and check:**
   - Can you name each one from its silhouette alone, with the label covered?
   - Same stroke weight, same corner rounding, same amount of detail as its neighbours?
   - Nothing reads as a different object (a "camera" that looks like a gun, a "bin" that looks like a cup)?
   - No text inside the drawing (except styles where text *is* the prop: tags, stickers, tape labels, stamps in mixed media and Vox).
5. Fix and re-check. Keep the sheet in the project (`assets/sheet.png`) and mention it in `REVIEW.md`.

## Shared rules (every style)
- **Silhouette first.** The outline alone must say what it is. Use the most typical, front-on view (a camera from the side with its lens visible, a database as a cylinder, a truck from the side).
- **Little detail.** 3–8 shapes. One or two details that identify it (a lens, a slot, a handle); nothing else.
- **One drawing language per film.** Same line weight, same corner radius, same colour logic in every drawing.
- **Size by role.** Hero 180–260 px on screen, supporting 120–160 px, small markers 48–80 px. Draw at a box size (e.g. 100×100) and scale it, so proportions stay equal.
- **Animate the wrapper.** Give each drawing an id on its outer `<g>` or `<div>`; GSAP moves that, never the paths inside.
- **Meaning colour only where it classifies** (status, category). Otherwise the style's neutral fill.

## 2D flat (AWS)
- **Box:** 100×100, front view, centred, ~10 px margin.
- **Line:** ink `#232F3E`, 2.5 px on screen whatever the scale (`vector-effect: non-scaling-stroke`), round joins and caps.
- **Fill:** the main body gets one soft 2-stop vertical gradient (pairs in `glyphs.py`: blue, teal, green, orange, lilac, yellow); secondary parts white; small dots and LEDs solid ink. No shadows, no outlines-only heroes.
- **Corners:** rounded rectangles rx 4–8 at 100 units; circles and ellipses welcome.
- **State:** an object not yet spoken about can be white-filled; when the narration reaches it, its gradient fades in and it scales 1.15×.
- **Renderer:** in `build.py`, `from glyphs import GLYPHS, glyph, defs` and add your drawing (`GLYPHS["truck"] = [...]`; keep them in `my_drawings.py` so the sheet check can load the same file) as a list of `(tag, attrs, role)`, roles `body` / `fill` / `line` / `ink`. `glyph()` then applies stroke, gradient and scaling, so the result always matches.

## 2D cartoon (Headspace, Klarna)
- **No outlines on fills**, no gradients. Flat colour shapes, one hue family per scene (`styles/cartoon.md`), ink `#26203B` only for eyes, limbs and type.
- **Characters:** bean or rounded-rectangle body, dot eyes, stick limbs with round hands; no mouths unless the emotion matters. Height 2.5–3 heads.
- **Objects as characters:** a thing that matters to the story gets two dot eyes and one colour, so it reads without a label.
- **Shapes:** circles, rounded rectangles, simple paths; corners generous (rx ≥ 12 at 100 units).
- **Motion-ready:** separate groups for body, each limb and eyes, so you can bob, wave and blink (`scaleY` 1 → 0.1 → 1 over 0.15 s).

## Isometric (Google Cloud, Airwallex)
- **Projection:** true isometric through one `P(x,y,z)` helper (30°); never fake it with skew per object.
- **Build from boxes:** every object is boxes, slabs and cylinders with three faces: top lightest, left mid, right darkest (e.g. white / `#E6EBF1` / `#CDD5DF`), outlined in the one brand ink.
- **Detail on faces:** slots, screens and LEDs are flat shapes laid on a face with the same projection.
- **Scale:** keep one unit size (e.g. 1 unit = 40 px) so a server and a person read at believable sizes.
- **Colour:** neutral plates; colour only for meaning (status, the thing being explained).

## 2.5D Vox
- Numbers that worked: one stroke weight for all marks (5–6 px on screen); a ring is ~1.1 turns with an open, overlapping end, drawn on in 0.4–0.6 s; a highlighter stroke is taller than the x-height of the text it marks, with slightly frayed ends; black-box tags ≥ 40 px bold name / 28 px role, white tags on dark grounds.
- On coloured table cells, ring instead of highlighting.
- Real photos and documents do most of the work (`media.md`). Draw only **annotations**: highlighter strokes (multiply blend, yellow `#FFE24A`), red circles and arrows drawn on with stroke-dashoffset, black-box tags, map pins, simple bar shapes in Vox orange `#F29A1F`.
- Hand-made feel: ring and arrow paths slightly irregular (2–3 control points off a perfect circle), drawn on in 0.4–0.6 s.

## Mixed media (Harvey, Cursor)
- Numbers that worked: stickers 120–220 px, price tags 260–420 px wide with a string hole, tape strips 30–44 px tall at ±3–8°, shadow `0 6px 14px rgba(0,0,0,.18)`, white print border 14–22 px, type on props Archivo Black ≥ 28 px.
- Drawn things are **paper props**: stickers (circle with white border and a soft 2 px offset shadow), price tags, paint chips, tape strips, torn-paper bars (a rectangle with a jagged top edge path).
- Slight rotation (±2–4°) and a white border on anything that stands for a print. Red marker `#D8361F` for rings, arrows, strikes.
- Never draw something a real photo should show.

## Build traps (cost us QA rounds)
- `mix-blend-mode: multiply` breaks under a parent with a transform: give the blend layer its own isolated parent, or bake the colour.
- Stroke draw-ons: set `stroke-dasharray` to ~1.05× the path length, or a dot remains at the start.
- Keep labels as siblings of a shape, not children of a transformed group you scale, or text blurs and resizes.
- Many simultaneous `clip-path` animations can produce black frames in the render: limit them, and check the final MP4, not only snapshots.

## When to stop drawing
If a shot needs more than ~3 new drawings, or the drawings start to dominate the film, the shot is probably saying too much: split it, or use real material instead.
