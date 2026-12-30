# Stage 6 — Build with TSVG (internal films)

TSVG is a vector video format: one XML file that a player draws live. Use it for films that stay inside the organisation; HyperFrames MP4 for anything going outside (`build-hyperframes.md`).

**The deliverable is ONE HTML file** (about 3 MB plus 2.9 MB per minute of narration, and a third more for embedding) that a colleague double-clicks and it plays in the browser, like an MP4 in a video player but with chapters, captions, speed and sharp zoom. Inside it: the TSVG player (0.15.0, bundled with this skill), the film, and every asset (the `.wav` narration, fonts, images, GSAP). No server, no install, no download and no voice generation when it is opened.

Everything before and after the build is the same as with HyperFrames: facts, story, storyboard, voice (`join_narration.py`), word cues from `assets/transcript.json`, captions, composition and QA rules. Only stage 6 (and the deliverable) differs.

## Commands
```bash
bash <skill>/scripts/tsvg_build.sh <name>          # THE build round: gen.py → HTML → every check + the frames to look at
bash <skill>/scripts/tsvg_build.sh <name> 12.4,31  # the same, but only these moments as frames
bash <skill>/scripts/tsvg check film.tsvg               # one check alone: errors as file:line, off-frame and overlapping text
bash <skill>/scripts/tsvg watch film.tsvg               # live preview while you edit
bash <skill>/scripts/tsvg export film.tsvg -o renders/film.mp4   # MP4 only on request, never to check a film
```
`scripts/tsvg` is the skill's own copy of the CLI (`scripts/vendor/tsvg/`, 0.15.0), so no TSVG plugin is needed and the CLI and the player always match. Element reference: `scripts/vendor/tsvg/spec/index.html`; read it for elements and attributes. The parts library (`assets/tsvg/oz-flat.tsvgl`) adapts the tsvg:tech components to this skill's look; don't copy the tsvg plugin's video styles themselves (paper, green captions). It finds Chrome by itself; elsewhere set `TSVG_CHROME=/path/to/chrome`. The first run installs `playwright-core` into `~/.cache/tsvg`.

## The generator pattern (same as HyperFrames)
Write one `gen.py` that holds palette, geometry, cues (`hf_helpers.Project(".").cue("word")` works unchanged) and writes `film.tsvg`. Fix things there and re-run. A 60 s film is ~500–600 lines. Worked example: `examples/aqi-2d-flat-tsvg/gen.py` (the AQI film, ported 1:1 from HyperFrames).

**Alignment first** (`components.md`): place by the frame grid (`col_x()`), and put text and data in self-measuring containers. `document()` imports `oz:` (`assets/tsvg/oz-flat.tsvgl`) and `c:` (`tsvg:charts`) for labels, cards, rows, numbers, sliders, chips, code cards and charts, `el("oz:card", [el("c:bars", values="114, 232, 75", labels="PM10 | PM2.5 | NO₂", w=700, h=380), el("oz:source", text="Source: CPCB")], kicker="Sub-indices", title="PM2.5 is highest", x=1400, y=460, w=780, at=t)`, and group them with `<row>`/`<col>`/`<grid>`. Part coordinates (`oz:link` points, sizes) must be plain numbers; `at`, `hl` and `op` take expressions. Parts inside the camera world work as usual (they are nodes). `tsvg check` validates their props.

**Start from `scripts/tsvg_helpers.py`**, not by copying the example: `Pr` (GSAP-style tweens → one TSVG expression, eases as `FNS`), `reveal()`, `el()`, `text()`, `lin()` gradients, `clip()`, `dash_phase()` (marching dashes), `captions_overlay()` (groups from `captions.py`), `glyph_tsvg()` (draws any `glyphs.py`-style drawing as TSVG, so drawings you make per `drawing.md` work in both engines), `document()` (the skeleton below, with the narration track) and `finalize()`. `Live(...)` (`.osc()`, `.wobble()`, `.drift()`) and `flow()` add the ambient layer: a value that breathes, a camera that creeps through a hold, dashes that run on a live connection. These are plumbing; layout, camera and look stay yours. **Wrap each beat (and each card) in its own `<group>`** so `tsvg_lint.py` measures a label against its own card. **Register your layout in a `Layout`** as you place things (`L.add(name, x, y, w, h, parent=…, pad=…, when=(t_in, t_out))`; `when` keeps boxes of different beats from being compared for every card, panel, label carrier and control; `L.hold(label, cx, cy, scale, show=[…], hidden=[…], t=…)` for every camera rest) and print `L.check()` at the end of the generator: it finds overflow, touching controls and holds that cut something at the edge or put it under the captions or the logo, before you render a frame.

Skeleton the generator writes:
```xml
<tsvg version="0.15" title="…" font="Inter">
  <layouts><layout id="landscape" w="1920" h="1080"/></layouts>
  <options><option id="lang" default="en"><choice id="en" label="English"/></option></options>
  <themes><theme id="paper" bg="#FBF7EA" fg="#232F3E" accent="#2FE39A"/></themes>
  <defs><!-- <fn> eases, <linear>/<radial> gradients, <clip>, <symbol> --></defs>
  <assets><font family="Inter" src="fonts/Inter.ttf"/><asset id="vo" src="assets/narration.wav"/></assets>
  <music src="vo" bus="voice" loop="0" vol="1"/>        <!-- our joined narration, from t=0 -->
  <timeline in="none"> <scene id="s1" dur="8.3"> … </scene> … </timeline>
  <overlay> <!-- captions, timed in video time t --> </overlay>
</tsvg>
```
- **Narration: generated locally with Kokoro, then embedded.** `join_narration.py` writes `assets/narration.wav`; reference it as one voice-bus track (`document()` does). No conversion. Scene durations come from `starts.tsv`, so pictures and words stay in sync with word-level cues. Don't use `<say>` with in-browser voices or the player's voice generator: the voice must already be inside the file.
- **Captions:** the groups from `scripts/captions.py`, each a `<text>` in `<overlay>` with an opacity expression of `t` and `when="=t>=st&&t<en"`.
- **Imports and packing:** `tsvg_single_html.py` flattens a film that `<import>`s libraries through the bundled CLI, so the page stays one offline file. The library path is absolute (`tsvg_helpers.OZ_LIB`): the CLI won't read files above the film's folder. A film that has its own `<music>` (our narration), `<backdrop>` and `<overlay>` never picks up tsvg:base's.
- **Fonts:** ship the font file (`assets/fonts/` or `fonts/`); canvas text can't use OpenType features, so digits are proportional and there is no real `<sub>`: use Unicode subscripts (NO₂).

## GSAP (web mode, TSVG 0.15)
A film can move its shapes with a real GSAP 3.15 timeline. Use it where it makes the motion better or the generator shorter: springs, bounces and overshoot, staggered groups, sequences on one object, count-ups. It mixes freely with the `Pr` expressions below; one property of one shape belongs to only one of them (the build stops with an error if both set it).

```python
box  = el("group", [card], id="box")                       # give what moves an id; wrap oz:/c: parts in a group with the id
JS = """
tl.from($('box'), { y: 900, rot: -8, ease: 'back.out(1.6)' }, cue.monitor);
enter(['p0','p1','p2'], { y: '+=120' }, cue.eight, { stagger: 0.12, ease: 'bounce.out', duration: 1 });
count('num', 0, 232, cue.highest);                         // a <text id="num"> that counts up
tl.to($('needle'), { rot: 64, duration: 1.2, ease: 'elastic.out(1, 0.5)' }, at('s3') + 0.4);
"""
doc = document(title, scenes, overlay_xml=caps, gsap=JS,
               cues={"monitor": C("monitor"), "eight": C("eight"), "highest": C("highest,")})
```
`document(gsap=…)` sets everything up: `tl` (one paused timeline, in **video seconds**; defaults 0.6 s, expo.out), `$('id', …)` the shapes, `cue.name` your word cues, `at('scene')` a scene's start, `count(id, from, to, t, duration, format)`. GSAP itself is copied into the film's `assets/lib/` and embedded in the HTML, so the film still plays offline.

- **`tl.from()` shows its start state from the first frame of the film.** Fine when that state is off-screen or `scale: 0`; otherwise shrunken or shifted things sit there early. For everything that must be invisible until it arrives use `enter(ids, from, time, options)`.
- Animate TSVG's own attributes: `x y rot scale sx sy opacity fill w h r draw blur text`. Not CSS names (`rotation`, `autoAlpha`, `scaleX`).
- The same time must always give the same picture: no `Math.random()`, `Date.now()`, timers or endless repeats (`repeat: -1`); use `random(n)` and finite repeats. `tsvg check` plays the film and jumps around in it, and reports a frame that differs.
- `cue("word")` in Python, `cue.name` only in the script. A part of a parallel film has no `cue.name` (`parallel.md`).
- An `oz:steps` strip that stays on over several scenes: `at="-1"` in the later ones, or it fades in again.
- `Pr`, `Live` and `flow()` remain the way to do ambient life and the camera.
- An `id` must be unique in the film. A shape with `repeat=` can't be animated by id; draw the copies as separate elements (`p0`, `p1`, …).
- `Layout` and `tsvg_lint.py` measure where the document puts things, so write the resting position in the XML and use `tl.from(...)` for entrances.
- Web mode plays in our HTML file, but not in claude.ai artifacts, the TSVG playground or the Flutter player. A film meant for those stays on `Pr`.
- GSAP is free to use here under its standard licence (gsap.com/standard-license). 3D with Three.js and sound made in code also exist: `scripts/vendor/tsvg/docs/web-mode.md`.

## Animation without GSAP: expressions
- Built-in eases are only `linear in out io back elastic step` (cubic). For GSAP-like motion define your own in `<defs>`, then use them in expressions:
```xml
<fn id="p2o" args="k">1-pow(1-k,3)</fn>      <fn id="p3o" args="k">1-pow(1-k,4)</fn>
<fn id="p3io" args="k">k&lt;0.5?8*k*k*k*k:1-pow(2-2*k,4)/2</fn>
<fn id="eo" args="k">k&gt;=1?1:1-pow(2,-10*k)</fn>    <fn id="bo" args="k,s">1+(s+1)*pow(k-1,3)+s*pow(k-1,2)</fn>
```
- Simple moves: `<anim prop="x" from="0" to="400" at="2.1" dur="0.8" ease="out"/>` (times relative to the scene). Several moves on one property, or exact GSAP curves: write the value as one piecewise expression of scene time `T` (the example's tween model does this for you).
- Camera: one `<group>` holding the world; animate its `x`, `y`, `scale`.
- Line draw-on: `draw` 0→1 on `path`/`line`; a path fills only at draw = 1, so use a separate shape for the fill.
- No dash offset: marching dashes are a `dash` pattern driven by an expression; travelling dots use `fract()`.
- Wipes, floods, zoom-throughs: animated `<clip>` (rect with `r`, circle).
- Lines and paths always have round caps.
- Deterministic only: no clocks; `rand(seed)` for variation.

## QA with TSVG
`qa.md` with one command: `bash <skill>/scripts/tsvg_build.sh <name>`. It prints the result of every check, the freezes, a contact sheet (one frame per scene) and the few complex frames to open. Fix, then run it again with only the moments you changed. The frames come from the deliverable itself, so there is no separate final check: the last run must end with `check ok · lint ok · plays ok`.

## Deliver
`renders/<name>.html` is what people get: open it in any browser and press play. Send it on chat or drop it in a shared drive.
- **Size:** the `.wav` adds about 4 MB per minute of film. Fine on a drive or in chat. Only when it must fit an email limit (roughly over 5 min of film): `python3 <skill>/scripts/tsvg_single_html.py film.tsvg -o renders/<name>.html --compress-audio`.
- The player is pinned to the version this skill was tested with. `--player-version latest` takes the newest npm release; run `tsvg_html_check.cjs` on the result before you send it.
- Attribute values over 100 KB break the player's parser, which is why assets are embedded as blocks and swapped to `blob:` URLs at load (the script does this; don't inline data: URIs in the document).
- Several languages later: TSVG can carry more narration languages in one file (`<choice id="gu" …>` + strings); that needs native `<say>` narration instead of one baked track. Mention it as an option, don't build it unasked.

## Known limits (vs HyperFrames)
Proportional digits only, no real sub/superscript, round caps on lines, no dash offset, a short list of built-in eases. Approximate these as above. HyperFrames-only features (its registry blocks, `media-treatment` grades, HDR footage) have no TSVG equivalent: if a film depends on them, use HyperFrames.

## Traps the pilot films hit
- **A whole-film camera world** goes in `<backdrop>` (`document(..., backdrop_xml=world)`; `T` there is video time). Keep the `<scene>`s as empty chapter shells timed from `starts.tsv`. Place the world with `el("group", world, **camera(CS, CX, CY))`; its anchor (960, 470) is the same one `Layout.hold` uses.
- **Composing expressions:** use `expr(p)` for the bare body of a number or `Pr`, never `p.e()[1:]` (a Pr with no tweens returns a bare number).
- **Live text** (count-ups, a value that changes): `text(..., live=True)`. Without it a leading `=` is shown as literal text, and `tsvg check` only warns that the text runs off-frame.
- **Drift then pan:** `Live(...).drift(rate, t0, t1)` hands the creep back after `t1`, so start the next camera tween at `t1` and it lands where you aimed.
- **Zero-length strokes still paint their round caps:** a line or path at `draw=0`, or a stroked rect at `h=0`, shows a dot. Not-yet-grown and retracted lines, rulers and columns need `opacity` 0 (or `cap="butt"` on a `<line>`; paths always have round ends) while their length is ~0. It is invisible on a contact sheet; check full-size frames.
- **Dimming a group** applies opacity to each child, so a dimmed cylinder shows its insides. Dim a flat copy, lay a ground-coloured veil over it, or dim the parts that don't overlap.
- **Particles and streams** need no loop in Python: `el("circle", repeat=26, **{"as": "i"}, x="=lerp(... fract(T/2.6+rand(i)))", ...)` draws 26 with their own phase.

