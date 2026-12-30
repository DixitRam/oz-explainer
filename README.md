# OZ-Explainer (beta)

A Claude Code plugin marketplace with one skill, **oz-video**: turn a department's own material (manuals, reports, decks, code, data, photos) into a 60–90 s narrated explainer video that replaces a PPT, for Software, Hardware, Environment, R&D or Sales.

- Only facts from your material, every number with its source on screen.
- Picks the style per topic (2D flat, 2.5D Vox, mixed media, 2D cartoon, isometric, documentary) and invents one visual idea per film.
- Storyboard approval before the build; real-frame QA after.
- Internal audience → one self-contained **.html** (TSVG, plays by double-clicking). Outside → **HyperFrames MP4**, or a project **.zip** in claude.ai.
- Oizom brand theme (Montserrat, colours, logos, product photos) in `themes/oizom/`.

## Commands
`/oz-video:auto <request>` lets the skill pick the style per topic and beat (it may mix styles). Fix a style with `/oz-video:2d-flat`, `/oz-video:vox`, `/oz-video:mixed-media`, `/oz-video:cartoon`, `/oz-video:isometric` or `/oz-video:documentary`, e.g. `/oz-video:vox PM2.5 limits, India vs WHO, for the sales team. Source: standards.pdf`.

## Install (Claude Code)
```
/plugin marketplace add DixitRam/oz-explainer
/plugin install oz-video@oz-video
```
Then ask: *"Make a 60–90 second explainer for new field engineers about onsite calibration. Source: manual.pdf. It's for our own team."*

Requirements are checked by `plugins/oz-video/skills/oz-video/scripts/setup.sh` (Node, ffmpeg, HyperFrames, Chrome, local Kokoro voice). The TSVG CLI and player are bundled.

See [PILOT-GUIDE.md](PILOT-GUIDE.md) for claude.ai use and pilot feedback.

## Third-party files
- Montserrat font: SIL Open Font License (`themes/oizom/fonts/OFL.txt`).
- `scripts/vendor/tsvg-*.js` and `scripts/vendor/tsvg/`: TSVG player (`@dixitram/tsvg`) and CLI, MIT. Refresh them with `scripts/vendor/update.sh <tsvg checkout>`.
- `scripts/vendor/gsap-*.js`: GSAP, © GreenSock/Webflow, [standard no-charge licence](https://gsap.com/standard-license).
- `scripts/vendor/tsvg/libs/`: Lucide icons (ISC); Inter, JetBrains Mono and Noto Sans Gujarati fonts (SIL OFL).
- Oizom logos and product photos: © Oizom Instruments Pvt. Ltd., from the Oizom Brand Guidelines; internal use.
