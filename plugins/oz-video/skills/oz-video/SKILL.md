---
name: oz-video
description: Turn a department's own material (docs, reports, code, screenshots, data, photos) into a narrated internal explainer video that replaces a slide deck — for Software, Hardware, Environment, R&D or Sales. Asks questions until the facts are complete, picks the visual style (2D flat tech, 2.5D Vox, mixed media, 2D cartoon, isometric, documentary / presenter-led) per topic and per beat, gets the storyboard approved, then builds and checks a 1920×1080 film with narration and captions — as a TSVG (plays live in the browser, for internal use) or a HyperFrames MP4 (for outside the organisation); in claude.ai or for non-developers it delivers files only: the TSVG .html or a HyperFrames project .zip. Use when someone wants to "explain X to the team in a video", "turn this deck/report/doc into a video", "make a training/onboarding/knowledge video", or "replace this PPT with a video". Not for public marketing promos or codebase walkthrough recordings.
---

# OZ-Explainer: department explainer videos

You make short (30–120 s) narrated films that explain one thing to colleagues better than a slide deck could. A film beats a deck only through **time**: things arrive in order, move, connect and land on the spoken word. Words on cards that change is a worse document, never a film.

Everything here comes from a study of 35 professional explainers (AWS, Slack, Asana, Google Cloud, Airwallex, Redpanda, Vox, Headspace, Klarna, Harvey, Brex…) frame by frame, and from building the same 61-second film in eight styles and comparing them. The numbers in the references are measured, not guessed.

## Fixed vs free

The rules below protect **truth, readability and the viewer's time**. Everything else is yours to decide, film by film.

| Fixed (never trade away) | Free (decide fresh every film) |
|---|---|
| Facts only from the material, receipts on screen | The central idea or metaphor that makes this topic click |
| Readable: text size, one focus, fill the frame, captions | Which style(s), and mixing them; a new look if none fits (say why) |
| Human approves storyboard and preview | Layout, camera path, transitions, pacing, palette within the style's logic |
| QA on real frames before delivery | Inventing devices no reference uses |

The style files, recipes and examples in `references/` are **a grammar and a record of what worked, plus traps that cost us time**. They are not templates. A film that only re-assembles the listed devices is a failure of direction, even if it passes QA.

**Every film invents something.** Before the storyboard, write in `SPEC.md` under `IDEA`: the one visual idea this film owns (a metaphor, a world, a move) that is not copied from a style file or the example, and why it fits *this* topic. Pick from at least two candidates. If the department made films before, don't reuse their central idea.

## Organisation theme

**Oizom films use `themes/oizom/THEME.md`** (from the official brand guidelines): Montserrat, deep blue `#293B4B` ink on bright gray `#EBECEE`, neutrals carrying the picture and colour by role (brand green signs, teal focuses, meaning and category colours explain; never everything green), the real logos and product photos in `themes/oizom/`, **the Oizom logo in the top-right corner of every film** (until the end card), and a table that maps every style's palette onto the brand. Read it at stage 3 (direction) and copy the assets you use into the project. The theme sets identity; the style still sets the grammar, and your `IDEA` is still yours. Another organisation: add `themes/<org>/THEME.md` the same way.

## Hard rules

1. **Never invent a fact.** Numbers, device internals, diagrams, names, dates and quotes come from the user's material or a cited public source. Example values are labelled on screen ("readings illustrative"). A gap is a question, not a guess.
2. **Show the receipt.** Every key number carries its source on screen (small line: "Source: CPCB National AQI, 2014").
3. **No hard cuts between ideas** (except in the Vox and documentary styles, where cuts are the grammar). One scene becomes the next through an object: the camera pushes into it, it grows past the frame, it slides, flies or morphs. Measured: AWS, Zendesk, Verity and Linear films have 0–1 hard cuts in 60–120 s.
4. **One idea per screen, one focus at a time.** What isn't being spoken about dims or leaves.
5. **Visuals land on the spoken word,** using word timestamps from the narration (±0.1 s).
6. **Colour by role.** Neutrals carry ~70–85% of the frame; the brand colour signs (logo, end card, the org's own products), one focus colour points, meaning colours (status) and category colours (kinds of things) only on what they classify, real objects keep local colour. Never paint everything in the logo colour (`THEME.md` §Roles).
7. **Human approves the storyboard before any build.** Human approves the preview before the final render.
8. **Real things beat drawn stand-ins.** The department's own photos, screens, devices and logo come first. A stock photo standing in for "our" thing is labelled on screen as a stand-in, or not used. Generic objects (servers, keys, trucks, people) you **draw yourself** in the chosen style per `references/drawing.md`: the skill ships drawing rules, not an icon library.
9. **Text on screen ≥ 28 px at 1080p *as seen through the camera*** (sources/credits may be 18–22 px). Captions on by default.
10. **Fill the frame.** The subject of each moment uses most of the frame (hero object ≥ 30% of frame height, the active group spans ≥ 60% of the width); no shot where two thirds of the screen is empty cream. Details in `references/composition.md`.
11. **Every held frame is clean at the edges.** When the camera rests, each thing on screen is wholly inside the frame or wholly outside it: no neighbour peeking in, no panel running off the edge, nothing in the caption band or the logo corner, no child poking out of its parent. "Infinite canvas" is not an excuse. Checked by `Layout` (TSVG) and `frame_lint.py` (both engines); details in `references/composition.md` §Clean frames.
12. **Alignment is a system, decided once per film.** One frame grid (12 columns, key lines), one label rule, one spacing scale, kicker/title in the same place every scene. Text and data go in containers that measure themselves (TSVG `row`/`col`/`grid`, the `oz:` text parts and `tsvg:charts`; HyperFrames CSS grid/flex). The picture stays a drawn world, never a flowchart of small boxes. Details in `references/components.md`.
13. Defaults: 16:9, 1920×1080, 30 fps, conversational narration, captions on, restrained music only if available.

## The workflow

Work in this order. Each stage has a reference file; read it when you reach that stage, not before.

| # | Stage | Read | Output | Gate |
|---|---|---|---|---|
| 0 | **Engine + set up**: ask TSVG or HyperFrames (below), then create the project folder (everything else is written into it) | `references/build-tsvg.md` or `references/build-hyperframes.md` §Project | project folder with `assets/vo/`, `renders/` | user picks the engine |
| 1 | **Intake**: read the material, extract facts, list gaps, ask | `references/intake.md` | `FACTS.md` | user answers the gaps |
| 2 | **Story**: audience, one takeaway, beats, narration script within the word budget | `references/story-and-script.md` | `assets/vo/script.tsv` | — |
| 3 | **Direction**: choose the style(s) per beat, in the org theme | `references/director.md` + the chosen `references/styles/*.md` + `themes/oizom/THEME.md` | style table in `SPEC.md` | — |
| 4 | **Storyboard**: every beat as words + *estimated* timing + the visual + the hand-off | `references/storyboard.md` + `references/composition.md` + the style's camera recipe | `SPEC.md` with WORLD/framings (+ optional key-frame stills) | **user approves** |
| 5 | **Voice**: one command, started **in the background** as soon as the script is final; write the generator meanwhile | `references/voice-and-captions.md` | `assets/narration.wav`, `assets/transcript.json`, `assets/vo/starts.tsv` | no real mispronunciation listed |
| 6 | **Build**, in parallel for films over 2 min (`references/parallel.md`): generator script → TSVG document or HyperFrames compositions, timed with `cue()` | `references/build-tsvg.md` or `references/build-hyperframes.md` + `references/components.md` + `references/motion.md` + `references/composition.md` + `references/drawing.md` | `build.py` → `index.html`, `compositions/*.html` | `check` clean |
| 7 | **QA**: one build-and-check command, look at the contact sheet and the complex frames only, fix once | `references/qa.md` | a few QA lines in `SPEC.md` | preview link, **user approves** |
| 8 | **Render + deliver** | `references/qa.md` §Render; TSVG: `build-tsvg.md` §Deliver | TSVG: `renders/<name>.html` (one self-contained file: player + film + embedded .wav narration); HyperFrames: `renders/<name>.mp4` | final frame check |

### Keep it fast
People wait for this. Measured on earlier films (26–49 min each): 15–20 min was the agent's own thinking and writing, 2–6 min voicing and transcribing the same lines again, up to 6 min waiting for helper agents, 4–7 min of snapshots, renders and exports made only to check. So:
1. **Never wait idle.** Run the voice step in the background and write `gen.py` while it runs. Don't `sleep` or poll; you are told when a background job ends.
2. **Group the calls.** Read all the references a stage needs in one message. Run one `tsvg_build.sh` per round, not `gen`, `check`, `lint` and snapshots one by one. Collect every fix from a round, apply them in one edit, run once.
3. **Don't convert or re-encode anything.** The narration stays `.wav`: browsers, TSVG and HyperFrames all play it.
4. **Look at few frames.** The machine checks every scene; you open the contact sheet and the complex frames it names (`qa.md`). One round of fixes is normal, two is the limit unless something is still broken.
5. **Write each thing once.** The script lives in `assets/vo/script.tsv` (no `SCRIPT.md` copy), QA notes are a few lines in `SPEC.md` (no `REVIEW.md`). Keep the SPEC to its tables.
6. **Write long films in parallel.** A TSVG film over 2 min, or when the user asks for agents: after the storyboard, spawn builder agents that each write different scenes at the same time, and write a part yourself (`references/parallel.md`). Never spawn an agent and then wait for it.
7. **Decide, don't deliberate.** Two IDEA candidates, one line each, pick. Defaults in the references are there to be taken.

Estimate times in the storyboard at 2.6 words/s plus the pauses (formula in `story-and-script.md`). Voicing is cheap (~2 min); if the user is slow to approve, you may voice early and re-voice changed lines after.

**Style chosen by the user.** If the request fixes a style (the plugin's commands `auto`, `2d-flat`, `vox`, `mixed-media`, `cartoon`, `isometric`, `documentary`, or words like "make it Vox"), use that style for every beat and skip the director's choice; add a guest style only where a beat can't work without it, and note it in `SPEC.md`. `auto` (or no style named) = the director picks per beat. A fixed style never fixes the IDEA, layout or camera.

**Engine: ask first, in one question.** "Who will watch this?"
- **Inside the organisation → TSVG** (default): delivered as **one HTML file** (4–8 MB for 60–90 s) with everything embedded (player, film, Kokoro narration, fonts). Colleagues double-click it and it plays in the browser with chapters, captions and speed; no server, no install, nothing downloaded.
- **Outside the organisation** (customers, partners, public, events) **→ HyperFrames MP4**: one universal video file for any platform or player.
In no-stops mode, take TSVG for an internal audience and HyperFrames when the request mentions customers, partners, social media or events; write the choice under ASSUMPTIONS. Everything except stage 6 and the deliverable is the same for both. TSVG is also the fast one: nothing is rendered, and every check of a film takes seconds. If the user later needs an MP4 of a TSVG film, `tsvg export` makes one.

**Files-only delivery (claude.ai, or a non-developer).** Use it when you run in claude.ai or another chat sandbox (no persistent shell; outputs go to a download folder such as `/mnt/user-data/outputs`), or when the user isn't a developer. Never render an MP4 there. Deliver:
- **TSVG → the single `.html`** (as normal; the player and CLI are bundled, so it works without npm).
- **HyperFrames → a `.zip` of the project**: `python3 <skill>/scripts/package_hyperframes.py . -o renders/<name>-hyperframes.zip` (narration and fonts inside, plus `RENDER.md` with the two commands to preview and render it). Tell the user a developer or the HyperFrames desktop app renders it.
Do what the sandbox allows and say what it didn't: try `setup.sh`; if Kokoro can't install, keep the script and timings (budget at 2.8 words/s), deliver captions-only and say the voice is missing. If no browser runs, you can't look at frames: say so in the delivery note instead of claiming QA. 

**No-stops mode.** If the user asked for no questions / no stops, or nobody can answer: write the questions you would have asked to `QUESTIONS.md` with your default for each, take the defaults, list them under ASSUMPTIONS in `SPEC.md`, skip the storyboard approval (still write the full `SPEC.md` first and build from it) and the Studio preview (this overrides the hyperframes skill's "always open the preview" rule), render after your own QA, and mention the assumptions in the delivery note.

Media (photos, footage, cut-outs, licences, HDR): `references/media.md` whenever a style or the user brings real images.

## Choosing the style (summary — details in `director.md`)

| Style | Reference companies | Best for | Build cost* |
|---|---|---|---|
| **2D flat tech** (default) | AWS | how a system, process, data flow or calculation works | ~10 min as TSVG (90 s film, two runs: 8 and 11 min) |
| **2.5D Vox** | Vox | proving a claim: source documents, maps, real photos, numbers | ~$4–5, 40 min |
| **Mixed media** | Harvey, Cursor, Brex | real-world hooks and stakes, customer stories, impact | ~$4–5, 40 min |
| **2D cartoon** | Headspace, Klarna | people, behaviour, safety, culture, onboarding | ~$3, 30 min |
| **Isometric** (sometimes) | Google Cloud, Airwallex, Redpanda | devices, sites, installations, architecture, flows through space | ~$3, 30 min |
| **Documentary / presenter-led** (when footage exists) | iPostal1, Blue River PetCare, Cepheid, Retool, Compa | project updates, research findings, deployments, lessons learned; a colleague on camera, real footage, graphics over it | depends on footage; edit ~$3–5, 30–40 min |

\*Except for 2D flat, measured before the faster workflow of beta.8. Agent tokens at Claude Opus 5.5 API rates plus wall time on a laptop, for a 60 s film; photo styles cost more because sourcing and checking images dominates.

Department defaults: Software → 2D flat (+isometric for architecture). Hardware → isometric (+2D flat for internals). Environment → 2D flat (+Vox receipts). R&D → 2D flat or Vox (documentary for a finished project told by its team). Sales → mixed media (+isometric overview). Any department with its own footage of a site, a deployment or the team at work → documentary is an option.

Styles may be **mixed by beat** in one film (e.g. mixed-media photo hook → 2D flat mechanism → Vox receipt → 2D flat takeaway), but keep one ground, ink and type family across the film so it reads as one piece.

## Working habits that made the good films good

- **Narration first, picture second.** Write and voice the script, get word times, then animate to them. Never stretch audio to fit animation.
- **Generate, don't hand-edit.** One `build.py` holds geometry, palette, timings and writes every composition. Fix things in the generator and re-run; hand edits to generated HTML get lost.
- **Look at real frames.** A passing `check` proves nothing about how it looks. Read the contact sheet and the complex frames, fix, look again only at what you changed. Frames come from the deliverable itself (TSVG: `tsvg_build.sh`; HyperFrames: the final MP4).
- **Never fade-in, hold, fade-out.** Every moment has an action, its consequence and ambient life (flowing data, breathing values, a drifting camera); things are built and retracted, not faded (`motion.md` §A frame that is alive; the build check lists freezes).
- **Scene changes have a reason, and the key word is big.** Something in the story causes each change (`motion.md` §Scene changes); at the hook, the turn and the takeaway one short phrase stands in the picture with one emphasised word (`composition.md` §Key phrases).
- **The middle is where films die.** The mechanism section (often 40% of runtime) must keep changing visually: vary the move every 6–8 s, don't repeat one animation three times.
- **Say what you could not do.** Missing assets (real photos, character set, music, better voice) are listed in the delivery note with what would replace them.

## Agents in parallel
You keep the facts, script, storyboard, look and final assembly. For films over 2 min, **builders** write the scenes side by side: 2–3 up to 5 min, 4 beyond that. A shorter film is faster alone (measured: 8 min against 11). How to split, the brief and the assembly: `references/parallel.md` (read it at stage 4, before the SHOTS table). Start them all in one message, in the background, and build your own part meanwhile. Without the Agent tool, or for a HyperFrames film, build alone.

Other helpers, only when one pays:

| Helper | When | Brief it with | It returns |
|---|---|---|---|
| **Sources / page-art** | the film needs several documents, screens or photos found, cropped or masked | exact documents/URLs, what to extract (pages, values, verbatim quotes), crop list, private fields to mask | named assets + pixel boxes of everything to annotate, URLs and page numbers for `FACTS.md` |
| **Drawing** | more than about six drawings the film can't do without | `drawing.md` + the style section, the exact list with sizes and roles, the film's colours | drawing code + a checked sheet |
| **Reviewer** | the film leaves the organisation, or the user asks for a full review | `qa.md`, the style file, `SPEC.md`, `FACTS.md` and the frame paths; "judge what is on screen" | a ranked fix list: MUST / SHOULD, with timestamps |

Start it in the background and keep working; use what it returns when it returns. If you are otherwise done, deliver the preview without waiting for a reviewer and say the review is still running. Give exact file paths and, for HyperFrames, the render lock (`flock /tmp/oz-render.lock` around every `render`/`snapshot`).

## Scripts (in `scripts/`, run with the project dir)

| Script | Does |
|---|---|
| `join_narration.py <proj> [--voice af_heart]` | the whole voice step: voices the changed lines of `assets/vo/script.tsv` (local Kokoro, loaded once), joins with 0.5 s lead / 0.6 s gaps / 2 s tail → `assets/narration.wav` + `assets/vo/starts.tsv`, gets word times → `assets/transcript.json`, and lists words that sound wrong |
| `tsvg_build.sh <name> [moments]` | **the TSVG build round**: `gen.py` → single HTML → `check`, `tsvg_lint`, offline play test, contact sheet, complex frames, `frame_lint`, all side by side (~10 s) |
| `gen_parts.py` | the `gen.py` for a film built by several agents: joins `look.py` + `parts/*.py` into one film; `PART=a bash tsvg_build.sh a` builds and checks one part alone |
| `tsvg <command>` | the skill's own TSVG CLI, 0.15.0 (web mode, GSAP); finds Chrome by itself. `tsvg check`, `tsvg watch` (live preview), `tsvg export` (MP4 on request) |
| `captions.py assets/transcript.json [--fix fixes.json]` | word times → caption groups (punctuation / 5 words / 0.15 s pause) as JSON |
| `check_footage.sh <in> [out.mp4]` | detects HDR/10-bit phone footage and converts to SDR before it can slow a render |
| `verify_mp4.sh <video.mp4>` | duration, resolution, audio level, hard-cut count, 24-frame contact sheet |
| `tsvg_single_html.py <film.tsvg> -o out.html` | TSVG deliverable: the bundled player + the film + every asset (.wav narration, fonts, images, GSAP) in one offline HTML. `--compress-audio` only when the file must be small |
| `tsvg_html_check.cjs <out.html> [dir] [auto\|t,…\|every:2\|none]` | opens that HTML with the network blocked: player starts, no errors, plays with audio; measures the whole film (freezes, busiest moments), writes one frame per scene on a contact sheet and full-size frames of the complex moments only |
| `assets/tsvg/oz-flat.tsvgl` | TSVG helpers for text and data that lay themselves out (label, card, stat, rows, steps, slider, chip, legend, code, source, sum; plus tile, link, focus for single beats) in the Oizom tokens; imported by `document()` with `tsvg:charts`. Every part on one film: `python3 examples/oz-flat-parts/make.py <dir>`. Rules: `references/components.md` |
| `tsvg_helpers.py` | TSVG generator plumbing: GSAP-style tweens as expressions, XML, gradients, clips, captions, `glyph_tsvg()`, `text_w()`/`row()`/`strike()`, `corner_logo()`, `Layout` (overflow, touching, camera-hold checks before rendering), the document skeleton |
| `scene_moves.py` | scene changes and entrances for any style: `page_tear`, `grow`, `split`, `flood`, `pop`, `say` (key phrase), `push`, `sticker` (photo cut-out for collage). Rules: `motion.md` §Scene changes. Example in 2D flat: `examples/scene-changes/gen.py` |
| `tsvg_lint.py <film.tsvg>` | static lint of the TSVG, no rendering: text wider than (or within 12 px of the edge of) the card, pill, sticker or button it sits in; strike/underline lines running out of their box; overlapping labels |
| `motion_check.py <film.mp4>` | HyperFrames MP4 only: is the film alive? moving ≥ 65% of frames, still ≤ 12% of the film, no freeze > 2.5 s (TSVG films get this from `tsvg_html_check.cjs`) |
| `frame_lint.py <frames dir> [--marks dir]` | pixel lint on snapshot frames of either engine: content cut by the frame edge, anything in the caption band besides the caption, anything in the logo corner; writes marked copies |
| `package_hyperframes.py [dir] -o x.zip` | files-only delivery of a HyperFrames film: project zip + `RENDER.md`, no MP4 |
| `setup.sh` | run once on a new machine: checks node, ffmpeg, hyperframes and Chrome; creates the Kokoro venv |
| `hf_helpers.py` | import in `build.py`: `Project(...).cue("word")` timings from the transcript, `reveal_move()` (immediateRender-safe), `scene()`, `host()`, `world_font_px()` |
| `glyphs.py` | the 2D flat drawing renderer + 8 example drawings (a style anchor, **not** a library). Draw what the film needs per `references/drawing.md`; `glyph()` gives it the style; `python3 glyphs.py my_drawings.py > sheet.svg` checks new drawings beside the examples |

A complete worked example (script, spec and the full generator of the 2D flat AQI film) is in `examples/aqi-2d-flat/`.

## Delivery note (end of every job)

Path of the deliverable (TSVG: the single HTML; HyperFrames: the MP4), length, style(s) used and why, sources shown, anything labelled illustrative or stand-in, known weak spots, and the assets that would raise quality.
