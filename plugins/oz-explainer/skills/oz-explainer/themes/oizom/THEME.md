# Oizom theme

Source: *Oizom Brand Guidelines* (official, 32 pages). Apply this theme to every film unless the user asks for another. It sets **identity** (logo, type, core colours, real products). The chosen style still sets the **grammar** (how things move and are drawn): map the style's palette onto the brand palette below instead of using the style file's own hex values.

## Colours (from the guidelines' palette)
| Role | Hex | Brand rule |
|---|---|---|
| **Primary green** | `#48B549` | Oizom's primary colour; titles, the one accent, "good / Oizom" |
| **Deep blue (ink)** | `#293B4B` | all text and line art on light grounds; the dark ground |
| **Bright gray (ground)** | `#EBECEE` | the main background; text on dark grounds |
| Electric blue | `#5C6F7E` | secondary ink (kickers, labels, axes) |
| Light green | `#94CE91` | secondary green (fills, second series) |
| Teal | `#3CBFC6` | use sparingly, only when another colour is needed |
| Yellow | `#FFD15C` | use sparingly (warnings, highlighter) |
| Gray | `#989798` | use sparingly (inactive, disabled) |

Full ramps for gradients and tints: green `#152616 #204922 #2E6E37 #399244 #48B549 #70C16F #94CE91 #B7DDB5 #DAEDDB` · blue `#293B4B #344B5E #5C6F7E #70808F #85929E #AEB7BF #C2C9CF #EBECEE` · grey `#414141 #494949 #606161 #818181 #989798 #C8C8C8 #E9E8E8 #FFFFFF` · teal `#3CBFC6 #76CBCB` · yellow `#FFD15C #FAD79C`.

Ready gradient pairs (top → bottom), in this order of use: green `#48B549→#94CE91` · teal `#3CBFC6→#76CBCB` · blue `#5C6F7E→#AEB7BF` · yellow `#FFD15C→#FAD79C` · light green `#94CE91→#DAEDDB`. Red is not a brand colour: use it only for "wrong / forbidden / over the limit" marks (`#D64545`), never as decoration.

**Meaning colours stay meaning colours.** Official scales (AQI categories, status red/amber/green) keep their own colours on the things they classify; the brand palette is for everything else.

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
| 2D flat | bright gray `#EBECEE` (cards `#FFFFFF`) | deep blue `#293B4B` 2.5 px | gradients from the green and blue ramps (`#48B549→#94CE91`, `#3CBFC6→#76CBCB`, `#5C6F7E→#AEB7BF`); yellow for highlights |
| Vox | dark shots on deep blue `#293B4B` instead of black; document shots on `#EBECEE` | white / bright gray on dark | highlighter `#FFD15C`; result bars `#48B549`; red only for "wrong / over the limit" |
| Mixed media | paper `#EBECEE` with grain; prints with white borders | deep blue | tape in deep blue (white type) and green; stickers in green/teal/yellow; marker red only for corrections |
| Cartoon | scene hues from the light tints (`#DAEDDB`, `#C2C9CF`, `#FAD79C`, `#76CBCB`) | deep blue for limbs, eyes, type | green as the hero colour |
| Isometric | `#EBECEE` floor, white plates | deep blue outlines | green for the thing being explained, teal/yellow for status |

The end card is the one place the brand is fully loud: green or deep blue ground, the right logo, the takeaway line in Montserrat SemiBold, optionally the tagline "Accurate Air Quality Monitoring And Advanced Data Analytics" only if it fits the film's purpose.
