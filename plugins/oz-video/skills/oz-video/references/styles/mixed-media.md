# Mixed media — real photos + graphic props

**References:** Harvey, Cursor, Granola/Brex launch films (UI cards floating over real photos; flat name pills; one sentence with a swapping word); collage vocabulary from studio work (photo prints with tape, torn paper, paint chips, marker).
**Best for:** hooks with real stakes, customer stories, deployments, impact. Scores: clarity 3, look 4, build ease 3/5.

> A grammar, not a template: the devices below are what worked in references and tests. Use them, bend them, or invent your own; the `IDEA` in SPEC must be yours.

## Look
Drawing rules for this style (silhouettes, shapes, colour logic, the sheet check): `../drawing.md`.

- One big **collage board** (e.g. 4000×3700 px): paper **#EDE6D8** with a light noise texture; graph-paper and kraft-paper **#CDAE82** areas.
- **Photo prints** with white borders and tape strips, slightly rotated (±2–4°).
- Props as data carriers: round stickers (items), **price-tag stickers (values)**, **paint chips (categories)**, torn-paper bars (quantities), **red marker #D8361F** rings/arrows/strikes, torn **highlighter #FFE14D** strips.
- Labels as **tape strips**: black tape + white type, yellow tape + black type (Archivo Black). Lower-third pill + tag butted together (Cursor 0:07.5–0:09.5).
- Ink #161616. Inter for small labels.

## Signature devices
| Device | Use it for | Ref |
|---|---|---|
| Open on a real photo with nothing drawn on it; the place carries the hook | stakes, "this is real" | Brex 0:07.5–0:14.75 |
| **A UI card floats over the photo; its number counts up; the photo falls away and the card stays** | moving from world to data | Brex 0:25–0:26.75 |
| Replace a screen in a real photo with your UI | "this is what you see" — strongest single image in tests | (AQI film) |
| One sentence holds, one word swaps | listing variants without a list | Attio/Harvey 0:10.5–0:16.25 |
| Camera flies between stations on one board; props carried along | zero hard cuts | (AQI film) |
| Ransom-letter mixed type for the punchline | one memorable punch, once | (AQI film) |

## Cut-outs, paper and scene changes
- **Sticker cut-out:** the real photo cut out whole, a white edge of ~10–12 px, a hard shadow with no blur down-right (12 px). One shadow direction for everything. `sticker()` in `scripts/scene_moves.py` makes it; TSVG `shadow="12 12 0 #121C25"`. The main subject in colour, supporting props may go soft black and white.
- **Texture barely visible:** grain at ~10% opacity. If you notice it, it is too strong.
- **Paper life:** cut-outs shift under ±0.5 px and ±0.08° six times a second. If someone can call it a wiggle, halve it.
- Props drop in from 170–240 px above in 0.28 s, pass their place by ~15 px and settle, 0.11 s apart.
- The page tear and the opening card (`motion.md` §Scene changes) belong to this style: it is made of paper.

## When the real material is a document (proposal, report, spec sheet)
One way that worked (Sales proposal, 83 s): the real pages are taped prints on one board; the camera tours them section by section; props carry the values.
- **Documents are texture at 1080p.** To make a line readable, **lift a crop out**: a clean high-dpi crop of that line rises off the page (scale 1 → 1.15, a soft shadow grows), then settles back.
- **Tape over private fields** (customer name, bank details) as part of the look, not as an afterthought.
- **Paint chips as table columns** (who does what), **price tags as formulas** ("unit price × units = line total"), **a rubber stamp** for a condition or the final signature.
- Trap: torn-paper bars must be sized from the data; a "torn" top edge can add 5–10% visual height.

## One board, one route (from a photo-led film)
Station A real photo + hook → B the parts as stickers on a photo → C the mechanism on graph paper with tags and marker → D the comparison as torn-paper bars → E the result as paint chips → pull back over the whole board → return to the opening photo, now annotated.

## Ideas to steal or beat
A page that folds into the next section; a sticky note that the narrator "writes" on; a receipt printer that prints the total line by line; a customer's checklist that ticks itself as the tour passes; a photo of the real device whose screen is replaced by the proposal's numbers. Invent your own.

## Pitfalls seen
- The mechanism station drifts into a plain chart; give it physical props (tags, chips, tape) and at least one photo.
- Rectangular prints only look cheap; 3–5 cut-outs (person, device, vehicle) make it real collage.
- Stand-in photos need an on-screen label; ask for the department's own photos first.
- Collage begs for foley (paper, tape, stamp); note it if unavailable.

## Assets that raise quality
Own photos (device on site, real city, real app screen), 3–5 background-removed cut-outs, scanned paper/tape/marker textures, paper-rustle and stamp SFX, light music.
