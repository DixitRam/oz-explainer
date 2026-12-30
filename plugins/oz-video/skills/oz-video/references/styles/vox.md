# 2.5D Vox — proof, documents, real-world grounding

**References:** Vox "Why all world maps are distorted", "How is wildlife trade linked to coronavirus outbreaks", "Why no aquarium has a great white shark". 60–100 cuts per film, a shot every 3.5–6 s.
**Best for:** proving a claim: the source document with a highlighter, maps, real photos, simple bars. Scores: clarity 5, look 3, build ease 3/5. **Receipts, not photos:** a full Vox film can be carried by 2–3 real documents plus dark data shots (tested: 85 s on WHO and CPCB documents, no photos). Don't drop Vox for lack of photos; drop it only when there is no source to show.

> A grammar, not a template: the devices below are what worked in references and tests. Use them, bend them, or invent your own; the `IDEA` in SPEC must be yours.

## Look
Drawing rules for this style (silhouettes, shapes, colour logic, the sheet check): `../drawing.md`.

- Grounds alternate by shot: near-black **#1B1B1B** (maps, bars, rulers), cream paper **#F3EBD3** (diagrams), desk grey **#D8D4CB** under white documents, real photos.
- Accents: highlighter yellow **#FFE24A** (multiply blend), Vox orange **#F29A1F** (bars, results), red **#E5433A** (pins, X marks).
- Type: Inter body; **Oswald uppercase** for location labels and big numerals; a mono face for typed text (IBM Plex Mono is not bundled: ship it in `assets/fonts/` or use a bundled mono).
- Paper grain on dark grounds: multiply is invisible on #1B1B1B; use overlay at 10–12%.
- **Black-box tags and lower thirds** (white text in black boxes, two lines: bold name / lighter role); captions as black boxes too.

## Signature devices
| Device | Use it for | Ref |
|---|---|---|
| **Source document slides in at an angle and settles; highlighter wipes left→right ~0.25–0.35 s per cell/word** | the receipt for a number/rule — strongest device in the whole study | great white 0:07–0:14 |
| Dark map, grey land, region fills colour from a point in ~0.35–0.5 s, red pin, camera dives in | where it happens | wildlife 1:00–1:07 |
| Photo with white bold uppercase location label top-left; slow push | grounding in a real place | wildlife 1:00–1:07 |
| Photo cut-out (subject) scaling faster than the blurred back plate | 2.5D depth on a still | great white 1:07–1:14 |
| Cream-paper diagram A → B → C with arrows, camera slides across | cause and effect chains | wildlife 6:00–6:07 |
| Red X drawn over a wrong value / box | debunking | wildlife 6:00–6:07 |
| Diagonal-edge wipe between shots | the designed hard change | map projections 1:37–1:44 |

## Building the two core shots (one way that worked; traps are the valuable part)
**Camera on a document.** Put the page in a `#cam` wrapper; push in steps: the heading at ~1.6×, then the row at 2.3–2.8× *before* the number is spoken, with the target near y≈470 (above captions). If the page is rotated, map the target box through the rotation before computing the camera move. Highlight in page-pixel boxes from `FACTS.md`, scaled to display.
- Traps: highlighter on coloured cells is invisible (ring them); a push that ends after the word arrives feels late; annotations on top of a document trip `check` occlusion: mark them `data-layout-allow-occlusion`.

**Chart and ruler shots.** One scale per shot; gridlines and bands behind, labels never sitting on a line; numbers placed by the data, not by eye.
- Traps: **the end state must state a true fact** (in a test a WHO bar ended reading "60"); two labels at one position must agree; when a scale changes between steps, rebuild the axis instead of rescaling the old one.

## Ideas to steal or beat
A ruler whose marks are the legal limits; a document that physically stacks on another to compare; the same number travelling from a photo into a table; two documents torn side by side; a map where the limit becomes a coloured border. Invent your own.

## Rhythm
Hard cuts are allowed here; keep each shot 4–7 s for internal teaching. Alternate grounds (dark → photo → cream → document) to keep attention without effects. Reuse the same document across shots so viewers see one source throughout.

Besides the hard cut: a document page that tears off to show the next source, or the thing being talked about sweeping across to cover the cut (0.44 s, slowest while it covers the frame). See `motion.md` §Scene changes. Location labels stay Oswald in black boxes; key phrases on dark shots follow `composition.md`.

## As a guest style
In a 2D flat or mixed-media film, use only the **document + highlighter** beat (slide the document in on the film's ground; skip the black frames).

## Pitfalls seen
- Few photos and few documents → the middle turns into diagrams. Plan 6+ real images or 2+ real documents, or keep Vox to one beat.
- Low-resolution scans (old gazettes) look blurry when pushed in: render at 300 dpi, push less, or lift the line out as a clean crop with a "from page N" tag.
- Background removal failed on street photos; hand-mask with clip-path polygons.
- Stand-in photos from other countries must be labelled on screen.
- Vox depends on paper grain, music and SFX; without them it feels bare.

## Assets that raise quality
Own photos (sites, devices, people at work), 2–3 pre-cut hero photos (subject/mid/back), the real source documents as PDFs, paper/grain texture, paper-slide + highlighter + marker SFX, music bed.
