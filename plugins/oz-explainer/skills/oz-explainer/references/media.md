# Media: photos, footage, cut-outs

## Order of preference
1. The department's own photos, screens, footage, device renders, logo (ask for them in intake).
2. Public-domain or CC-licensed images (Wikimedia Commons, Natural Earth for maps), each checked by eye and credited.
3. A drawn version in the film's style.

Never use a photo of *another* place/device as if it were ours without saying so on screen ("Illustrative photo: monitoring station, Leith, UK"). In the AQI tests, no freely licensed photo of an Indian monitoring station existed; stand-ins weakened the film. Ask the user early.

## Licences and credits
- Keep `CREDITS.md`: file, source URL, author, licence, what it shows, used where.
- Print a small credit on or under each photo (18–20 px), or a credits line at the end for CC-BY.
- Skip images with unclear licences, watermarks, recognisable private people, or other companies' branding.

## Look at every image before using it
Open it, check it shows what you think, check resolution (≥ 1600 px wide for full-frame), check for text/logos you don't want.

## Documents as real material
Official documents, reports, proposals and spec sheets are real material as strong as photos: Vox and mixed-media films can be carried entirely by them.
- **Fetching:** official links die. Try the official URL, then an official mirror (.gov.in, who.int, the publisher's repository), then the Internet Archive copy of the official URL; record which one in `FACTS.md`. Check the file is really a PDF (`file x.pdf`); repository pages often return HTML.
- **Text:** `pdftotext -layout`; no text layer = a scan: read the page image, quote carefully, say so in `FACTS.md`.
- **Pages to images:** `pdftoppm -r 150 -f N -l N -png doc.pdf out` for full pages; 250–300 dpi for a crop you will push into. At 1080p a full page is texture, not reading: to make a line readable, **lift a crop out** (a clean higher-dpi crop that rises off the page) or push the camera in until the line is ≥ 28 px.
- **Annotate in page pixels:** record the box of every cell/line you will mark (in the PNG's pixels) in `FACTS.md`, then scale to display size in `build.py`.
- **Private fields** (customer names, bank details, signatures, personal data): mask them (tape, blur block, a "sample" sticker) before anything else; never rely on them being small.
- Highlighter (multiply) disappears on coloured cells: ring or box those instead.

## Logos and "transparent" PNGs
Files named `*_light`, `*_transparent` are often fake: a checkerboard painted into an opaque image. Check before use:
```bash
magick logo.png -format "%[opaque] %[channels]\n" info:     # "True ..." = no real transparency
```
If opaque: ask for the SVG, or key out the background (`magick logo.png -fuzz 8% -transparent "#FFFFFF" out.png` for a plain background; a checkerboard needs the real file). Look at the result on the film's ground.

## Footage safety: HDR
Phone footage is often HDR (HLG / PQ). HyperFrames then renders through a slow HDR path (observed: > 60 min instead of 1.5 min). Always run:
```bash
bash scripts/check_footage.sh in.mov out.mp4     # detects HDR and converts to SDR BT.709 H.264 if needed
```

## Cut-outs (2.5D, mixed media)
- Try `npx hyperframes remove-background <img>`; check the alpha. It returned empty masks on two street photos in tests.
- Fallback that works: hand mask with a CSS `clip-path: polygon(...)`. Draw a grid over a crop, read the coordinates off it, write the polygon, check.
- For parallax: a blurred/darkened copy of the photo as the back plate, the cut-out in front, move/scale them at different speeds (front 1.0–1.08×, back 1.0–1.03× over the shot).

## Maps
Use Natural Earth (public domain) and project locally (e.g. a small Python script writing SVG paths). No network at render time.

## Screens of your own app
Real screenshots beat redrawn UI. Crop to the region being explained, show a cursor/ring callout, zoom 1.0 → 1.15 over the beat.
