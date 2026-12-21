# OZ-Explainer (beta)

A Claude Code plugin marketplace with one skill, **oz-explainer**: turn a department's own material (manuals, reports, decks, code, data, photos) into a 60–90 s narrated explainer video that replaces a PPT, for Software, Hardware, Environment, R&D or Sales.

- Only facts from your material, every number with its source on screen.
- Picks the style per topic (2D flat, 2.5D Vox, mixed media, 2D cartoon, isometric) and invents one visual idea per film.
- Storyboard approval before the build; real-frame QA after.
- Internal audience → one self-contained **.html** (TSVG, plays by double-clicking). Outside → **HyperFrames MP4**, or a project **.zip** in claude.ai.
- Oizom brand theme (Montserrat, colours, logos, product photos) in `themes/oizom/`.

## Install (Claude Code)
```
/plugin marketplace add DixitRam/oz-explainer
/plugin install oz-video@oz-explainer
```
Then ask: *"Make a 60–90 second explainer for new field engineers about onsite calibration. Source: manual.pdf. It's for our own team."*

Requirements are checked by `plugins/oz-explainer/skills/oz-explainer/scripts/setup.sh` (Node, ffmpeg, HyperFrames, TSVG CLI + Chrome, local Kokoro voice).

See [PILOT-GUIDE.md](PILOT-GUIDE.md) for claude.ai use and pilot feedback.

## Third-party files
- Montserrat font: SIL Open Font License (`themes/oizom/fonts/OFL.txt`).
- `scripts/vendor/tsvg-*.js`: TSVG player (`@dixitram/tsvg`), MIT.
- Oizom logos and product photos: © Oizom Instruments Pvt. Ltd., from the Oizom Brand Guidelines; internal use.
