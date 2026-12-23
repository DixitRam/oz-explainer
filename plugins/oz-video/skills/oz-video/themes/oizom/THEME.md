# Oizom theme

Source: *Oizom Brand Guidelines* (official, 32 pages). Apply this theme to every film unless the user asks for another. It sets **identity** (logo, type, core colours, real products). The chosen style still sets the **grammar** (how things move and are drawn): map the style's palette onto the brand palette below instead of using the style file's own hex values.

## Colours: roles, not "everything green"

Big brands don't paint their films in their logo colours. Google's illustration guidelines pair *one* core colour with neutral greys on white and say not to force all four logo colours into one picture; AWS is squid ink + orange in its brand, but its architecture icons give every service *category* its own colour (and it retired a blue that was oversaturating its site); Asana keeps coral for the logo symbol and brand moments; IBM Carbon puts its blue on rich neutrals and built a separate chart palette, adding warm hues its brand lacked; Material 3 and Atlassian assign colours to *roles* (primary, secondary, tertiary accents, neutral surfaces, error) and use the brand colour only for the primary action or a brand moment. The common rule: **neutrals carry the picture, the brand colour signs it, a few role colours explain it.**

### The palette (from the brand guidelines)
Primary green `#48B549` · deep blue `#293B4B` · bright gray `#EBECEE` · electric blue `#5C6F7E` · light green `#94CE91` · teal `#3CBFC6`/`#76CBCB` · yellow `#FFD15C`/`#FAD79C` · gray `#989798`.
Ramps for tints and gradients: green `#152616 #204922 #2E6E37 #399244 #48B549 #70C16F #94CE91 #B7DDB5 #DAEDDB` · blue `#293B4B #344B5E #5C6F7E #70808F #85929E #AEB7BF #C2C9CF #EBECEE` · grey `#414141 #494949 #606161 #818181 #989798 #C8C8C8 #E9E8E8 #FFFFFF`.

### Roles
| Role | Colours | Use it for | Never for |
|---|---|---|---|
| **Neutrals** (~70–85% of every frame) | ground `#EBECEE`, cards `#FFFFFF`, ink `#293B4B`, secondary ink `#5C6F7E`, lines `#C2C9CF`, disabled `#989798` | grounds, cards, text, line art, UI chrome, everything that is just "there" | — |
| **Brand** (≤ ~10% of a frame) | green `#48B549` | the logo, the end card, Oizom's own products and the Oizom "hero" of a story, one brand moment (a title kicker) | focus rings, underlines, cursors, ticks, strips and highlights on every object |
| **Focus** (one per film, one thing at a time) | default teal `#3CBFC6`; or yellow highlighter `#FFD15C` for text; or a thicker deep-blue stroke | "look here": rings, ripples, underlines, the travelling dot, the active row | permanent decoration |
| **Meaning** | success / allowed / done / good air: green `#48B549` · warning / caution: yellow `#FFD15C` (text on it in ink) · error / forbidden / over the limit: red `#D64545` · info: teal | only on the thing that has that state, while it has it | decoration; green ticks on neutral list items |
| **Categories** (kinds of things: departments, device types, data series, pipeline stages) | in this order: teal `#3CBFC6`, green `#48B549`, electric blue `#5C6F7E`, amber `#E8A33D`, violet `#7A6FD0`, coral `#E07A5F` (the last two extend the brand palette, as IBM did for charts: the brand has no warm or purple hue) | one colour per category for the whole film, ≤ 5 on screen, a legend or label the first time | changing a category's colour mid-film; using a category colour as focus |
| **Local colour** | what the object really is, muted toward the palette: cardboard `#E9C48A`, wood, skin tones (a range), sky `#CFE3F0`, plants `#8DBB7E`, metal `#AEB7BF` | real-world objects in illustrations | turning every object green |
| **Data** | sequential: the blue ramp (or green ramp when "more is better"); diverging: green ↔ red only when it means good ↔ bad; official scales (AQI, CPCB/EPA categories) exactly as published | charts, maps, heat | brand tints on an official scale |

Real screenshots, photos and footage keep their own colours; never tint them to the brand. On a dark ground (end card, dark shots) captions switch to white with a deep-blue halo: `captions_overlay(groups, dark=[(t0, t1)])`.

### Budgets (check on hold frames)
- At most **one focus colour + the meaning colours** in a frame, and **≤ 3 hues besides the neutrals**. Not counted: official scales (the six AQI colours), screenshots, photos, and chart series that need more hues (`frame_lint.py --ignore`).
- Brand green under ~10–15% of the coloured area unless the shot *is* about Oizom (a product shot, the end card).
- If green appears, a viewer must be able to say what it means there: "Oizom", "OK/allowed", or "good". If they can't, make it neutral or the focus colour.
- `frame_lint.py --colour` reports the green share and the number of hues per frame.

Gradient pairs for hero fills (2D flat), pick by role: neutral hero `#5C6F7E→#AEB7BF` · focus hero `#3CBFC6→#76CBCB` · Oizom product / success hero `#48B549→#94CE91` · warm `#FFD15C→#FAD79C`.

## Type
- **Montserrat** (`fonts/Montserrat.ttf`, variable, OFL licence): SemiBold for main titles, Medium for secondary titles, Regular for body and labels; Bold for big numbers. Fallback: Helvetica Neue.
- HyperFrames: Montserrat is not bundled, so add `@font-face { font-family: Montserrat; src: url(assets/fonts/Montserrat.ttf); font-weight: 100 900; }`. TSVG: `<font family="Montserrat" src="fonts/Montserrat.ttf"/>` and `font="Montserrat"` on `<tsvg>`.
- Keep the skill's readability floors (≥ 28 px on screen); generous leading and tracking, as the guidelines ask.

**Pronunciation (Kokoro):** respell in `script.tsv` only, never on screen. These respellings are unconfirmed guesses: ask the team how they say each name, and fix this list. Oizom → "Oy-zom", Envizom → "En-vy-zom", Polludrone → "Pollu-drone", AQBot → "A-Q-Bot", Odosense → "Odo-sense", Dustroid → "Dust-roid". `check_pronunciation.py` will still flag the brand names (the ASR doesn't know them); those flags are expected once you've respelled.
**Measuring text:** Montserrat is wider than Inter; measure with the real font file (PIL `ImageFont.truetype("…/Montserrat.ttf")` with `set_variation_by_axes([weight])`) before fitting labels.

## Logo (`logo/`)
| File | Use |
|---|---|
| `oizom-horizontal-on-light.png` | black wordmark; on bright gray or other light grounds |
| `oizom-horizontal-on-dark.png` | white wordmark; on deep blue or dark photos |
| `oizom-square-on-light.png` | stacked version, centred placements |
| `oizom-mark.png` | the green circle with the air swirl, alone |

Rules from the guidelines: horizontal logo in corners, square or horizontal when centred; clear space of one "O" on all sides; the only solid grounds allowed behind it are **bright gray #EBECEE** and **deep blue #293B4B**; never stretch, skew, recolour, rotate, add effects or rearrange it; on photos, black logo only over light areas and white only over dark ones.
**In every film: the Oizom logo sits in the top-right corner**, as in the brand's presentation layout.
- **Which file:** `oizom-horizontal-on-light.png` on light grounds; `oizom-horizontal-on-dark.png` while the ground is dark (deep blue, dark photos). Copy both into `assets/logo/`.
- **Where and how big:** 220 px wide (65 px tall), right edge 96 px and top edge 54 px from the frame (inside the action-safe box). Full opacity, no effects, never recoloured or animated except a 0.4 s fade-in at the start.
- **When:** from the first frame until the end card begins; the end card shows the big logo instead, so the corner one goes away there.
- **Keep the corner clear:** no content, labels or camera framing in x > 1560, y < 150 at any moment; check it on every snapshot.
- **TSVG:** `la, lo = corner_logo(until=<end card start>, dark=[(a, b), ...])` from `tsvg_helpers.py`; pass `extra_assets=la` to `document()` and add `lo` to the overlay.
- **HyperFrames:** in the root `index.html`, above every scene host: `<img id="corner-logo" class="clip" src="assets/logo/oizom-horizontal-on-light.png" data-start="0" data-duration="<end card start>" style="position:absolute; right:96px; top:54px; width:220px; z-index:50">` (a second one with the on-dark file, timed to the dark stretches, when the ground goes dark).

## Products (`products/`, real photos with transparency, from the guidelines)
`polludrone.png` (the same housing is shown for Odosense and Dustroid in the guidelines), `weathercom.png`, `aqbot.png`, `envizom-dashboard.png` (Envizom on a monitor).
- Names exactly: Polludrone®, Weathercom®, Odosense®, Dustroid®, AQBot™, Envizom™ (the mark on first mention on screen is enough).
- Never stretch, crop into, mirror or skew a product photo; scale it uniformly. These are ~450–600 px images: show them ≤ ~500 px tall on a 1080p frame, or ask for the Press Kit originals for bigger shots.
- A product the film talks about appears as its real photo, not a drawing.

## Motif (optional, use with taste)
The air swirl from the mark (curved lines ending in loops) is the brand's graphic motif: the guidelines use it large and faint in a corner of green title pages. A film may use it the same way (green `#48B549` ground, swirl in `#70C16F` at ~40% scale, cropped by the frame) for a title card or the end card. Don't make every scene green; the guidelines' content pages are bright gray with deep blue text.

## How each style adapts
| Style | Ground | Ink / lines | Accent and fills |
|---|---|---|---|
| 2D flat | bright gray `#EBECEE` (cards `#FFFFFF`) | deep blue `#293B4B` 2.5 px | neutral and teal gradients for most heroes, green only for Oizom's own thing or success (see Roles); yellow for highlights |
| Vox | dark shots on deep blue `#293B4B` instead of black; document shots on `#EBECEE` | white / bright gray on dark | highlighter `#FFD15C`; result bars `#48B549`; red only for "wrong / over the limit" |
| Mixed media | paper `#EBECEE` with grain; prints with white borders | deep blue | tape in deep blue (white type); stickers in teal/yellow, green only on Oizom's own items; marker red only for corrections |
| Cartoon | scene hues from the light tints (`#DAEDDB`, `#C2C9CF`, `#FAD79C`, `#76CBCB`) | deep blue for limbs, eyes, type | local colours for people and things; green only on Oizom's people/products (uniform, device) |
| Isometric | `#EBECEE` floor, white plates | deep blue outlines | category colours per kind of thing, teal for focus, green for Oizom devices and "OK" status |
| Documentary | the footage itself (graded neutral, never tinted green); graphic cards on white `#FFFFFF` or deep blue `#293B4B` at 90% | deep blue on light cards, white on dark | lower-third accent rule in teal `#3CBFC6` (focus); green only on Oizom's own people, devices and the end card |

The end card is the one place the brand is fully loud: green or deep blue ground, the right logo, the takeaway line in Montserrat SemiBold, optionally the tagline "Accurate Air Quality Monitoring And Advanced Data Analytics" only if it fits the film's purpose.
