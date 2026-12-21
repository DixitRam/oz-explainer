# SPEC — AQI explainer, style 4: modern 2D flat / tech (AWS)

- **Format:** 1920×1080, 30 fps, 61.46 s. Audio: assets/narration.wav (Kokoro, from video-aqi). Captions on (v1 grouping).
- **Look:** ground #FBF7EA, ink #232F3E 2–2.5 px strokes, secondary #6B7785. Soft 2-stop gradients inside line art (blue→green monitor, cyan→lavender, green→mint, orange→pink, lavender→pink tiles). CPCB category colours only for categories. Inter; labels = small grey kicker over regular-weight name; numbers 700–800 tabular.
- **Motion:** one continuous take; pull-out, carousel slide, zoom-through (object grows past frame and becomes next stage), corner-bracket frames, dashed connectors with travelling dots, UI sliders. expo.out entries, power3.inOut camera.
- **Scenes (host → film s):** hook 0–8.3 · poll 8.3–16.33 · pan 16.33–42.9 · cyl 42.9–49.5 · gau 49.5–56.45 (overlaps out) · out 55.35–61.46 · captions 0–61.46.
- **Facts:** CPCB NAQI 2014 breakpoints. PM2.5 75→149, PM10 140→127, NO₂ 45→56; mean 111; AQI 149 Moderately polluted; prominent PM2.5. Readings illustrative; bands drawn equal width (said on screen).
- **Source of truth:** build.py → index.html + compositions/*.html. Edit build.py, re-run.
