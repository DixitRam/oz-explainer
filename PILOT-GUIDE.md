# OZ-Explainer: pilot guide

Turn your own material (a manual, report, deck, doc, data) into a 60–90 s narrated explainer video for your team, instead of a PPT.

## Two ways to use it

| | Claude Code (developers) | claude.ai chat (everyone else) |
|---|---|---|
| Install | `/plugin marketplace add DixitRam/oz-explainer` then `/plugin install oz-video@oz-video`; run the skill's `scripts/setup.sh` once (it tells you what is missing) | download the repo (Code → Download ZIP), zip the folder `plugins/oz-video/skills/oz-video`, then claude.ai → Settings → Capabilities → turn on code execution → Skills → upload it |
| You get | internal: one `.html` film · external: an `.mp4` | internal: one `.html` film · external: a HyperFrames project `.zip` (a developer or the HyperFrames desktop app renders the MP4) |
| Voice | local Kokoro voice | Kokoro if the chat sandbox allows the install; otherwise captions only (it will say so) |
| Time / cost | ~10 min for a 60–90 s drawn `.html` film, plus your answers and approval; MP4 and photo films take longer | not yet measured |

`setup.sh` checks Node, ffmpeg, HyperFrames and Chrome, and creates the voice environment. TSVG is bundled; no other plugin is needed.

## Commands
`/oz-video:auto <request>` lets the skill pick the style per topic and beat (it may mix styles). Fix a style with `/oz-video:2d-flat`, `/oz-video:vox`, `/oz-video:mixed-media`, `/oz-video:cartoon`, `/oz-video:isometric` or `/oz-video:documentary`, e.g. `/oz-video:vox PM2.5 limits, India vs WHO, for the sales team. Source: standards.pdf`.

## How to ask
> Make a 60–90 second explainer for **[audience]** about **[topic]**. Source: **[attach or path to the document]**. It's for **our own team** / **customers**.

Then answer its questions (one batch), approve the storyboard, and review the preview. The `.html` plays by double-clicking it: no server, nothing to install.

## Rules it follows
- Only facts from your material; every number shows its source; example values are labelled.
- Oizom brand theme (Montserrat, deep blue on bright gray, Oizom green, real logos and product photos).
- Picks the style per topic (2D flat, Vox, mixed media, cartoon, isometric, documentary) and invents one visual idea per film.

## Pilot feedback (please send after each video)
1. Topic, department, which way you used it (Claude Code / claude.ai).
2. Did it work end to end? Where did it stop or fail?
3. Facts: anything wrong or invented?
4. Would you show this instead of your PPT? Score 1–5.
5. Time it took you, and any setup problems.
