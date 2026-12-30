# Stage 4 — Storyboard (`SPEC.md`), the approval gate

The storyboard is what the user approves. It must let them picture the film without watching it, and let you build it without deciding anything new. Every adjective becomes a number.

## `SPEC.md` template

```markdown
# SPEC — <title>

GOAL:   after watching, the viewer <understands/does> <one sentence>.
OUTPUT: 1920×1080, 30 fps, ~<N> s. Narration local TTS (<voice>). Captions on. Music: none / <file>.
SOURCES: <list, as shown on screen>.
ASSUMPTIONS: <defaults taken without an answer; illustrative values>.

IDEA
- Candidates: <2–3 visual ideas for this topic, one line each>.
- Chosen: <the one this film owns> — why it fits this topic: <one line>.
- Borrowed from the style file / example: <list>; invented here: <list>.
- Where it is seen: <the beats and moments where the idea is ON SCREEN, every half of it (e.g. "slide" at s2 12.4 s AND "stretch" at s2 18.0 s; payoff at s8 61 s)>. An idea that is only narrated is not in the film.

LOOK
- Ground <hex>, ink <hex> at <px> strokes, secondary <hex>; brand colour (where it appears and why) <hex>; focus colour <hex>; meaning colours used; category colours (category → hex) if any.
- Meaning colours: <which colours mean what, and only where>.
- Type: <family>, labels <px>/<weight>, numbers <px>/<weight>, captions <px>.
- Drawing language: <e.g. thin line art with 2-stop gradients inside, no shadows>.

MOTION
- Entrances <ease, duration>, camera <ease, duration>, hand-off device(s).
- Banned: <hard cuts / slideshow cards / bullet lists / glow / text moving after it lands / ...>

STYLE TABLE
| Beat | Time | Job | Style | Why |

SHOTS
| # | Time | Narration (cue words in CAPS) | Picture | Hand-off to next |
| 1 | 0.0–7.6 | "Your phone says the air quality index is 149. But no SENSOR ever MEASURED 149." | Street, monitor on pole; phone rolls 087→149 on "149"; tag "75 µg/m³" on "sensor"; ≠ on "measured" | camera pushes into the monitor; its body fills the frame |

QA: <filled in at stage 7: what you fixed, what you accepted>.
```

## WORLD / framings (camera styles: 2D flat, isometric, Vox maps)
Add this to SPEC before building:
```
World: 4200×2400. Stations: device (600,1200) · server (2100,1200) · browser (3600,1200)
Framings: F1 device  cx=600  cy=1150 s=1.0   (reading)
          F2 server  cx=2100 cy=1150 s=1.0   (reading)
          F3 overview cx=2100 cy=1200 s=0.46 (recap only: glyphs drawn 1.6× bigger, 3–5 labels)
Text: world px = 28 / smallest reading scale (here 1.0 → 28; overview labels 64 world px)
```
Every shot row names its framing. A framing below 0.85× is never used to show new information.

## Rules for a good board
- Every shot names its **hand-off** (what object carries the eye into the next shot). "Cut to" is only allowed in Vox beats.
- A hand-off also says its **reason** ("tears off, because a year passes"). List the key phrases with their one emphasised word in the Picture column.
- Every number on screen points to `FACTS.md`.
- The mechanism section changes its visual move every 6–8 s (slide → zoom-through → stack → flood), never the same move three times.
- No shot is a title card with bullets. If a beat is just a list, make the items objects that arrive, group and get used.

## Showing it to the user
Give the SPEC in chat as a compact table (time, narration, picture). Optionally render 3–4 key-frame stills from a first rough build so they can judge the look. Ask: *approve, or what to change*. Don't start stage 5 before an answer unless the user said to go without stopping.
