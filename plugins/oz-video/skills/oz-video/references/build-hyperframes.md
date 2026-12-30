# Stage 6 — Build with HyperFrames

HyperFrames renders HTML + CSS + GSAP to video by seeking a paused timeline frame by frame. If the `hyperframes` skill is installed, read it for the full contract; this page lists what mattered in practice.

## Project (stage 0, before intake)
```bash
npx hyperframes init <dir> --skip-skills --skill=hyperframes   # into a new, empty folder
cd <dir> && mkdir -p assets/vo assets/sources renders
```
Do this first, then write `FACTS.md`, the script and audio into it. If the folder already has files, run init in a scratch folder and copy `hyperframes.json`, `meta.json`, `package.json` (and `CLAUDE.md`/`AGENTS.md` if wanted) across.
Layout: `index.html` (root: scene hosts + `<audio>`), `compositions/<scene>.html` (one per scene), `assets/` (narration, transcript, images, fonts), `build.py` (the generator), `SPEC.md`, `FACTS.md`.

## The generator pattern (do this)
Write **one `build.py`** that holds palette, geometry helpers, scene timings (read from `assets/vo/starts.tsv`), word cues (from `assets/transcript.json`) and writes `index.html` + every `compositions/*.html`. Fix everything there and re-run `python3 build.py`. A 60 s film is typically 500–700 lines.

**Use `scripts/hf_helpers.py`** (import it or copy it in):
```python
import sys; sys.path.insert(0, "<skill>/scripts")
from hf_helpers import Project, reveal, reveal_move, scene, host, world_font_px
from glyphs import defs, glyph
P = Project(".")
T0 = P.scene_start("s3")                      # scene host start (absolute)
t = P.cue("eight") - T0                       # scene-relative time of the spoken word
t2 = P.cue("sub-index", after=30) - T0        # first occurrence after 30 s
```
**Time every animation from `cue()`, never hard-coded seconds**: a re-voice then moves everything with the words. (The example `build.py` predates this and hard-codes times; copy its drawing patterns, not its timing.) `cue()` raises if a word is missing, so a script edit that drops a cue word fails loudly.
Style-specific geometry (isometric `P(x,y,z)`, cylinders, cards) stays in `build.py`.

## Contract points that bit us (and the fix)
1. Each composition: content inside `<template>`; root styled as `#root`; host `id` = `data-composition-id` = the key in `window.__timelines[...]`.
2. One paused timeline per composition, registered **after** its tweens.
3. Every timed element: `class="clip"`, `data-start`, `data-duration`. Scene hosts get `data-track-kind="graphics"`; the caption host `captions`.
4. Reveals of hidden things: use `tl.fromTo(el, {opacity:0,...}, {opacity:1,...})` with the explicit `opacity:1` — a cold seek otherwise lands invisible (`gsap_cold_seek_hidden_fromto_missing_reveal`).
4b. **immediateRender trap:** a `fromTo` whose *from* state has `opacity:1` renders that state at t=0, so an element meant to appear at 40 s is visible from the first frame (seen as stray travelling dots). For anything hidden before its moment use `reveal_move()` (a 0.01 s opacity reveal, then the move with `immediateRender:false`). Same for repeated moves of one element: add `immediateRender:false` to every tween after the first.
4c. A dot that repeats a path (data flowing): park it at opacity 0 between runs, build each run with `reveal_move()`; never leave a finished dot sitting at the end of its line.
4d. `check` warns `line_unread` when a text appears for less than its reading time (~0.3 s a word + 1 s): hold it longer or cut words.
5. Never put a CSS `transform` on an element GSAP transforms (scaleX in CSS + GSAP scaleX = conflict). Set the start state in the `fromTo` instead.
6. No `repeat:-1`; finite repeats only. No `Math.random()`/`Date.now()`; seed any variation.
7. Never tween `display`/`visibility` on a `.clip`; animate a child.
8. Asset paths `assets/...` (no leading slash), also inside compositions.
9. Annotations placed on documents/photos on purpose: `data-layout-allow-occlusion`. Content intentionally beyond the frame (phones rolling numbers, camera worlds): `data-layout-allow-overflow`; intended overlaps: `data-layout-allow-overlap`.
10. Fonts: Inter, Playfair Display, EB Garamond, Archivo Black, Oswald and a few others are bundled; any other family needs `@font-face` to a file in `assets/fonts/`.
11. Media files from phones may be HDR — convert before use (`media.md`), or the render switches to a very slow HDR path (an hour instead of 1.5 min).
12. Polygon shapes that must stay geometrically true while growing (iso towers): tween `attr:{points:"..."}` instead of scaling.
13. A camera = one wrapper element (`#cam`) holding the whole world, tweened in x, y, scale; world coordinates stay fixed.

## Commands
```bash
python3 build.py                          # regenerate
npx hyperframes check --json              # lint + runtime + layout + motion + contrast; fix every error
npx hyperframes snapshot --at 4,12,20     # PNG frames of the complex moments only (qa.md); READ them
npx hyperframes preview --background      # persistent Studio preview for the user; --status / --stop
npx hyperframes render -o renders/<name>.mp4   # once, after approval
```
On a machine with little RAM, never run two renders (or a render and snapshots) at once; serialise them: wrap every `render` and `snapshot` in `flock /tmp/oz-render.lock …` (helpers too).

## Warnings you may accept (after looking)
- `text_over_line` on isometric plane labels sitting on their own panel.
- Sub-28 px text for source lines and photo credits (18–22 px is fine there).
- Composition file length warnings for one-world scenes.
- `text_below_floor` only on frames of a pull-back / recap framing that carries no new information (see `composition.md`).
Everything else: fix.

**Layout lint.** `check` reports overflow inside a composition, but not a camera world's framing. After `npx hyperframes snapshot --at <hold moments>`, run `python3 <skill>/scripts/frame_lint.py <snapshot dir> --marks <dir>/lint` and fix every finding on a hold frame (`composition.md` §Clean frames).
