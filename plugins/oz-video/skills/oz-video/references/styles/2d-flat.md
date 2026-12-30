# 2D flat tech (AWS) — the default

**References:** AWS "What is Amazon Aurora?", "AWS Security Hub", "Amazon VPC Lattice". All three: 0–1 hard cuts, one continuous take, labels only, no on-screen sentences.
**Best for:** how a system, process, data flow or calculation works. Scores: clarity 5, look 4, build ease 4/5.

> **Alignment:** follow `references/components.md`: one frame grid, one label rule, one spacing scale. Text and data (labels, cards, rows, numbers, charts) go in self-measuring containers or `oz:` parts. The actors stay drawn objects in a world, not tiles and arrows.

> A grammar, not a template: the devices below are what worked in references and tests. Use them, bend them, or invent your own; the `IDEA` in SPEC must be yours.

## Look
- Ground cream **#FBF7EA** (light) or deep slate (dark variant, VPC Lattice). Ink **#232F3E**, strokes **2–2.5 px**, round joins. Secondary ink #6B7785.
- Thin line art; **hero objects filled with a soft 2-stop gradient** inside the line (blue→green, cyan→lavender, green→mint, orange→pink, lavender→pink). No shadows, no outlines-only heroes.
- Faint background line art (topographic lines, a line-art skyline) at 10–20% ink.
- Type: Inter. Labels = **small grey kicker over a larger regular-weight name** ("One station / Monitor"). Numbers 700–800 tabular. No bold sentences.
- Meaning colours only on what they classify.

## Real feel (what our first films missed)
- **A world, not a chart.** AWS draws things with volume (cylinders rising from discs, cubes, a cloud, a shield, a city of line art) on a faint background world (topographic lines, a grid, a skyline). Put the mechanism *on objects* (the sensor, the street, the air, the device) and use a chart for one beat at most. A film that is mostly axes and bars reads as a dashboard.
- **Always alive:** follow `motion.md` §A frame that is alive. In this style that means: dashes flow on every live connection, the hero breathes or its ring pulses while it's spoken about, sparkles twinkle round the active icon, the camera never fully stops, and things grow out of discs and points instead of fading in.

### Moves seen frame by frame (ideas, not a checklist; AWS first)
- **Shrink to a dot, grow the next idea from it** (AWS RDS 0:40): the world collapses to one object, then to a dot. The dot stretches into a dashed line, the line tips into a bar, the bar opens into the next panel. One scene ends and the next starts without a cut or a fade.
- **Carry and become** (Semtech): the hero shrinks and travels to where it belongs, the next object slides in under it, and the dot becomes part of it (a radio node that starts emitting rings).
- **Flow through the device** (Climeworks; closest to Oizom): during a hold, particles keep streaming in on one side and out on the other, and the fan turns. Air through a sensor, readings through a gateway.
- **A screen that never sits still** (Google Cloud Spanner): a held monitor or phone keeps sliding its panels.
- **Pan away while the next arrives** (Visa): the old scene slides off one edge as the new objects drop in from the other, in the same second.
- **Eclipse morph** (Mastercard): a flat disc slides across a round object and becomes the next shape (globe → logo).

## Signature devices
| Device | Use it for | Ref | Part |
|---|---|---|---|
| Open huge on a gradient object, pull out to reveal it as an icon in context | the hook / the main actor | Aurora 0:07.5–0:09.3 | drawn (`glyph_tsvg`) + camera |
| Row of gradient square tiles with a white inner circle sliding in; newest label dark, earlier ones grey | lists of components/inputs | Aurora 0:11–0:12.5 | `oz:tile` in a `<row>` + `oz:label` |
| Dashed connectors with dots travelling along them | data flowing between parts | Aurora 0:30–0:37 | `oz:link flow=1 dot=…` |
| Corner-bracket frames opening around the active part | focus, "this one" | VPC Lattice 0:22.5–0:29.7 | `oz:focus` |
| UI-like slider tracks with a knob | values, ranges, thresholds, scaling | Aurora 0:39–0:46 | `oz:slider` |
| Zoom-through: object grows past frame, its gradient becomes the next stage | moving inside a component | Security Hub 0:15–0:22 | clip + camera (hand) |
| Speedometer/segmented dial with a needle | a level or category | Aurora 1:26 | drawn (`glyph_tsvg`) |
| Status list rows with a gradient highlight bar | results, checks | Security Hub 0:54–0:56 | `oz:rows marks=…` |
| Gradient cylinders rising from discs | comparing quantities | (AQI film) | drawn; or `c:bars` on an `oz:card` |

## Scene changes and key phrases in this style
All four changes of `motion.md` §Scene changes suit 2D flat, drawn with this style's thin ink line and no hard shadow: the page tears where a chapter ends, a tile or card grows into the next shot, a card opens to show the result, the last ground comes through a dial or a zero. Between them the camera keeps travelling. Key phrases in Montserrat, one bold word in the focus colour (`composition.md`). Example: `examples/scene-changes/gen.py`.

## One way to build a mechanism section
Put the parts on one card; reveal step by step with brackets; move the value along a track; carry the result (a chip) back to its owner; dim everything else. Repeat for the next input with a *variation* (different entry, faster) — never the identical move three times.

## Camera world recipe
1. Lay the system out as a world larger than the frame (e.g. 4000×2400 world px), components 600–900 px apart, so each can be framed on its own at ≥ 1×.
2. List the framings (centre x, y, scale) per beat in `build.py`; keep reading framings ≥ 0.85×. Author text at `world_font_px(28, smallest_reading_scale)`.
3. One `#cam` wrapper; power3.inOut 0.8–1.2 s between framings; zoom-throughs 0.6–0.9 s; entrances expo.out 0.5–0.7 s.
4. Pull back below 0.85× only to show a connection or for the recap, with small detail dimmed (`composition.md`). **Pull-backs must still fill the frame:** a three-station overview lands near 0.45×, so give each station an overview-only version (glyph and label scaled 1.6–2×, faded in as the camera pulls back, faded out on the way in), or bring the stations closer for that shot.
5. Draw devices, servers, brokers, databases, people etc. with the 2D flat rules in `drawing.md` through `glyph()` (`scripts/glyphs.py` has 8 examples to match); hero glyph 180–260 px, others 120–160 px, white fill until spoken about, then its gradient and 1.15×.

## Ideas to steal or beat
A data packet that is a physical object (an envelope, a parcel) changing as it passes each stage; a component that opens like a drawer to show its inside; the whole system drawn as one machine; a timeline strip under the diagram that fills as the story moves. Invent your own.

## Pitfalls seen
- Sparse world: primitive boxes and no people read thin. Draw proper objects per `drawing.md` (silhouette first, 3–8 shapes) and check them on a sheet.
- Long panel sections get repetitive; vary the move every 6–8 s.
- Keep labels off strokes (lint helps).
- Hand-placed text drifted off its cards, rows didn't line up, and label gaps changed from object to object. Fix with the grid, the one label rule and self-measuring containers (`components.md` §1–5).
- Charts drawn by hand had no source and uneven scales. Use `c:` on an `oz:card` (`components.md` §Charts).

## Assets that raise quality
Real product photos and app screenshots, brand gradient pairs, calm tech music bed + soft UI clicks/whooshes, better voice.
