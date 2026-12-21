# Worked example: the AQI 2D flat film as TSVG

The same 61.5 s film as `../aqi-2d-flat/`, generated as a TSVG document by `gen.py` (~590 lines).
Compared frame by frame with the HyperFrames render: 18 visual devices exact, 4 approximated (single caption shadow, Unicode subscripts, proportional digits, round line caps), none impossible. Output 90 KB `.tsvg` (14 KB gzipped) vs a 6.4 MB MP4.

Read it for patterns: GSAP-style eases as `<fn>`s, every tween turned into a piecewise `=expr` of scene time `T`, the camera as one group's x/y/scale, clips for floods and wipes, the narration as one voice-bus track with captions in `<overlay>` timed from the transcript.
Paths point at the original project; copy the pattern, not the paths. **Copy its craft, not its film**: your film's `IDEA` must be its own.
