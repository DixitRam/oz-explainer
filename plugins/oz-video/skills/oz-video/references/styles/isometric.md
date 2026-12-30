# Isometric — devices, sites and flows in one world

**References:** Google Cloud "Cloud Storage in a minute", Redpanda explainer, Airwallex explainer, Verity (0 hard cuts in 120 s), Riskcast.
**Best for:** a device, an installation, a site, architecture, anything that happens in space. Scores: clarity 4, look 4, build ease 3/5. Use "sometimes", not by default.

> A grammar, not a template: the devices below are what worked in references and tests. Use them, bend them, or invent your own; the `IDEA` in SPEC must be yours.

## Look
Drawing rules for this style (silhouettes, shapes, colour logic, the sheet check): `../drawing.md`.

- Pale floor **#F5F7FA** with a faint dashed iso grid (Redpanda 67–75 s).
- Objects: white/grey plates outlined in **one brand ink** (e.g. slate #22364F). No shadows or gradients on plates.
- **Colour only for meaning** (status, categories); one accent on a neutral world (Riskcast).
- Labels laid on planes: floor text `transform: matrix(.866,.5,-.866,.5)`, upright wall text `matrix(.866,.5,0,1)` (Verity 30–37 s). **Key numbers on upright planes** — skewed text reads slower.
- Inter 700–900; plane labels ≥ 26–28 px *at camera scale*.

## Geometry helpers (write once in build.py)
```python
U = 44                                   # px per grid unit at scale 1
def P(x, y, z=0, ox=760, oy=330):        # grid → screen
    return (ox + (x - y) * 0.866 * U, oy + (x + y) * 0.5 * U - z * U)
def box(x, y, w, d, h, fill_top, fill_l, fill_r, ink): ...   # three polygons
```
Towers/stacks that grow while staying true iso: tween polygon `attr:{points}` (expo.out), not scale.

## Signature devices
| Device | Use it for | Ref |
|---|---|---|
| One continuous camera through one world, stations far apart | the whole explanation | Verity whole film |
| A box splits into floating layers that slide sideways; cables link objects | internals, layers, architecture | Redpanda 8.75–15 s |
| Tiles pop in around a hero (0.07–0.25 s stagger) until the grid fills | building up a system | Redpanda 67.5–75 s |
| Items drop onto an iso stack | accumulation, quantities | Airwallex 15–22.5 s |
| Clock/route lines laid flat on the floor | time windows, paths | Verity 30–37.5 s |
| **Data lives in the world**: bands = tile rows, values = tower heights, thresholds = planes the tower pokes through | calculations made physical | (AQI film) |
| Final pull-back over the whole world | recap no slide can do | (AQI film) |

## Scene changes
Stay in the one world: the camera travels. From `motion.md` §Scene changes use *object becomes the next shot* (a plate or device grows into its own scene) and *open / split* (a housing drawn by us lifts its lid to show the inside). Skip the page tear: a flat sheet breaks the depth.

## Ideas to steal or beat
A building whose floors are the layers of the system; a day passing with light and shadows moving; a cutaway that slices a device open; a city block where each house is a customer site. Invent your own.

## Pitfalls seen
- Generic box cities read empty; an iso prop kit (people, vehicles, the real device, phone) is the biggest upgrade.
- Camera framing is hand-tuned per station: keep stations ≥ 1.5 screen-widths apart, check tall objects stay in frame, 3 snapshot loops expected.
- Lint `text_over_line` fires on plane labels; judge by frames.

## Assets that raise quality
Iso SVG prop kit in one stroke weight and ink (including the company's devices), brand accent colour, soft music + ticks on tile drops and camera moves.
