# Alignment: how every frame lines up

The 2D flat look (colours, gradients, line art, motion) was right in the pilots. The **alignment** was not:
- labels drifted off their cards;
- rows didn't share an edge;
- the gap between a drawing and its name changed from one object to the next;
- connectors ran through text;
- charts were hand-drawn bars with no source;
- titles jumped to a new spot every scene.

Good alignment is a **system decided once per film**, not a nudge per frame. This file is that system. It takes its discipline from the TSVG libraries (auto layout, parts that measure their own text), not their picture: **the picture stays the 2D flat world** (`styles/2d-flat.md`, `drawing.md`). Never turn a film into a flowchart of small boxes and arrows.

## 1. The frame grid (decide before placing anything)
1920 × 1080:
- **Content box** x 96–1824, y 54–890. Below that is the caption band; the logo corner is x > 1560, y < 150 (`composition.md`).
- **12 columns**, 122 px wide with 24 px gutters. Column *i* starts at x = 96 + i·146. `tsvg_helpers.col_x(i, span)` returns the left edge and width.
- **Key lines:** centre x 960; thirds x 672 and 1248; a kicker/title line at y 150; the "ground" line where objects stand (one per scene, usually y 700–760).

Put every hero, card edge and text block on these lines. Reuse the same lines in every scene, so a cut or a camera move lands things where the eye already is. In a camera world, choose holds so the subject lands on these lines **on screen** (`Layout.hold`).

## 2. Drawn objects and their labels
- **Every drawing has a box**: its bounding box at the size drawn (`glyph_tsvg` sizes). Align the boxes, not the centre points you happened to type.
- **Objects standing on something share a ground line** (bottoms aligned). Floating icons share a centre line. Never mix the two in one row.
- **Equal gaps edge to edge.** When sizes differ, centre-to-centre spacing makes the gaps look uneven, so measure from edge to edge. A row of 3–5 objects: equal gaps, and the group centred on a key line.
- **One label rule per film:**
  - Under the object: centred, 18 px below its box.
  - Beside it: left-aligned, 24 px right of its box, centred on its height.
  - Pick one and give every sibling the same side and offset.
  - Kicker over name, always the same two sizes (e.g. 22/34).
- **Optical corrections:** circles and triangles look smaller than squares of the same box, so grow them about 4%. A play-triangle or arrow sits slightly right of the box centre. Text in a pill is centred on cap height, not the font box.
- **The same object is the same size** every time it reappears, unless the change itself is the point.

## 3. Text
- **Kicker over name** (small grey 500 over larger ink 500) for every label. Title 36/600 on cards. Numbers 700.
- **Align by role.** Labels under objects are centred. Text on cards and in lists is left-aligned to one edge. Numbers in a column are right-aligned. Never centre several lines on a left-aligned card.
- **Line length:** a card text block ≤ 40 characters a line. Wrap with `maxw`, not by shrinking the font.
- **Repeated text sits in one place.** A kicker/title that appears in several scenes stays on the same line and the same left edge (y 150, x 96 or the column the layout uses).

## 4. One spacing scale
| Gap | Use |
|---|---|
| 12 | inside a row (a dot and its text) |
| 20–24 | inside a card, between a label and the next |
| 32 | card padding |
| 40–48 | between cards, between a chart and its neighbour |
| 96+ | between groups on the stage |

Don't invent in-between values. Siblings of one kind share widths (`w=` on repeated cards) and heights.

## 5. Let layout do the measuring
- **Group text-heavy things in a container.** TSVG's `<row>`, `<col>` and `<grid cols="2" gap="40">` place children and measure text with the real font. A card holds its title, chart and source; a `col` holds a stack of labels. Only the container gets coordinates, so nothing drifts or overflows.
- **The `oz:` parts** (`assets/tsvg/oz-flat.tsvgl`, imported by `tsvg_helpers.document()`) do this for the pieces every film repeats. They are helpers for **text and data**, not a picture vocabulary:
  - `oz:label`: kicker + name, optional leader;
  - `oz:card`: a white card that stacks its content;
  - `oz:stat`: a number with kicker and source, can count up;
  - `oz:rows`: a status list with right-aligned values;
  - `oz:steps`: a strip of equal steps;
  - `oz:slider`;
  - `oz:chip`;
  - `oz:legend`;
  - `oz:code`;
  - `oz:source`;
  - `oz:sum`: the final frame.
  - Read each one's `doc=` for props. Every part on one film: `python3 examples/oz-flat-parts/make.py <dir>`.
- `oz:tile`, `oz:link` and `oz:focus` also exist (a gradient tile, an orthogonal connector, corner brackets). Use them for a single beat where an AWS-style tile row or a data link is the right picture. The main actors stay **drawn objects** in a world.
- Entrance moves (`at`) keep a part's place in the flow, so a staggered build never shifts the others.
- A left-anchored label (`ax=0`) also needs `align="start"`, or its kicker centres over the name. Titles need `maxw` wide enough not to wrap (e.g. 1300).
- Wrap parts that fade out in `until(t, …)` (`tsvg_helpers`), so `tsvg check` stops counting them as on screen once they're gone.
- Hand-placed things still go through `Layout` in the generator (`build-tsvg.md`), so overflow and touching show up before rendering.

## 6. Connections
- **Prefer the real connection:** a pipe, a cable, air moving, a road, a radio wave, drawn as part of the world. Use an abstract line only when there is no physical one.
- **Abstract lines:** straight or one elbow, never diagonal spaghetti. Edge to edge: start and end on an object's box, never at its centre or inside its label. Leave about 8 px before an arrowhead meets a box.
- **What a line means:** solid is a fixed relation; marching dashes are data that keeps moving; a dot riding it is the one trip being narrated. Use an arrowhead only when direction matters. Lines are 2.5 px deep blue, and teal only while that link is being said.
- **Fan-out:** branches leave from one point and turn at the same x (or y), so parallel lines stay evenly spaced.
- **Never through text**, never crossing another line when another route avoids it. A leader points to the object, not its name, and runs through empty ground.
- Focus brackets frame the whole thing being said (object + name, or the whole card), one set at a time.

## 7. Charts
- **Choose by the question.**
  - Change over time: `c:line`.
  - Compare a few amounts: `c:bars` (≤ 7) or `c:hbars` (ranked, long labels).
  - Share of a whole: `c:hbars` in % (a donut only for 2–4 parts).
  - One proportion: `c:ring`.
  - One headline number: `oz:stat`.
  - A trend in a row: `c:spark`.
- **On a card:** kicker (what + unit), title (the finding: "Rises after 6 pm"), the chart, then the source. Never a bare "Chart".
- **Label directly:** values on the bars, categories beside them. Use a legend only for 4+ categories or an official scale.
- **Colour:** teal by default. The series being talked about is teal and the others `$neu2`. Categories use `$cat1…$cat6` in order for the whole film. Official scales (AQI) use the published colours exactly.
- **Honest scales:** bars start at zero; two charts being compared share `max=`; rounded numbers with units; real data from FACTS.md, or labelled "example data".
- **Readable:** chart text ≥ 26 px on screen, the chart ≥ 700 px wide. Grow it in once, then hold. Point at the finding (a colour change, brackets, a leader), not with motion on every bar.
- A chart is one beat, not the film.

## 8. Check every hold frame
1. Does each thing sit on a grid line, and do siblings share an edge or centre and a size?
2. Is the label rule the same for every object, with equal gaps between like things?
3. Are kicker and title where they were in the last scene?
4. Does every line run edge to edge without crossing text?
5. Is every chart on a card, with its finding as the title, and a source?
6. Is nothing past its parent? (`tsvg check`, `tsvg_lint.py` and `Layout.check()` catch most of it; judge the rest at full size.)

## HyperFrames (MP4)
Same system in HTML/CSS:
- The grid is CSS grid, 12 × 122 px with 24 px gutters, inside 96 px margins.
- Cards and lists use flex/grid with the spacing scale.
- Labels: `.kicker` over `.name`.
- Connectors are SVG paths with `stroke-dashoffset` for flow.
- Charts: search the registry (`/hyperframes-registry`), then style them to §7.
