# Worked example: "How AQI is calculated" in 2D flat (AWS style)

A finished 61.5 s film built with this skill's method (clarity 5/5 in the style comparison).

- `script.tsv` — the narration, one scene per line (input to `scripts/join_narration.py`).
- `SPEC.md` — the storyboard/spec the build followed.
- `build.py` — the complete generator (~600 lines): palette, gradient defs, camera, slider-pair mechanism, cylinders, gauge, captions. Read it for patterns: word cues from the transcript, one camera wrapper, zoom-through hand-offs, fromTo reveals with explicit opacity.

Facts: CPCB National AQI (2014). PM2.5 75 µg/m³ → sub-index 149 (band 61–90 → 101–200), PM10 140 → 127, NO₂ 45 → 56; AQI = max = 149, Moderately polluted; readings illustrative.
Paths inside build.py point at the original project; copy the pattern, not the paths.

**Copy its craft, not its film.** Borrow the techniques (cues, camera wrapper, reveals, gradients). Don't reuse its idea (sliders mapping a reading to an index, cylinders, a gauge) unless your topic genuinely is that; your film's `IDEA` must be its own.
