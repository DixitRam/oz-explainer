# Stage 2 — Story and narration script

## The arc (sections optional, order fixed)
context → problem → main idea → how it works → impact → limitations → takeaway

A strong 60 s internal explainer usually uses five: **hook (a surprising contrast) → what's involved → how it works (2–3 steps) → the twist / rule → takeaway.**

Example (AQI, 61 s): "Your phone says 149, but no sensor measured 149" (hook) → 8 pollutants, averaged (what's involved) → one pollutant's reading → band → sub-index, then two more (how) → it isn't the average, it's the highest (twist) → category + "AQI is your worst pollutant, not your average air" (takeaway).
(The AQI examples in these references show the *form*. If your topic is the AQI too, find your own hook, numbers and takeaway wording.)

## Find the film's form
Same subject, different films. Pick the form that fits the idea, not "title → bullets → logo":
- **a contrast** (what you think vs what's true) — great hooks
- **one object changing** (a reading travels from sensor to dashboard)
- **a journey** through a system or a place (isometric, 2D flat camera move)
- **a day passing** (6 AM → 6 PM readings, shift handover)
- **before / after** (old process vs new)
- **a proof** (claim → document → highlighted line → number) — Vox
- **a document tour** (walk one real document section by section; each section answers "what is it for, what does the customer check"; end on the decision it leads to)
- **a field procedure** (why it matters → what to carry → the steps in the source's order on one recurring object → the "never" rules → how to finish and check). Keep it a journey, not a list: the same device/screen stays on stage while the steps happen to it.
- **troubleshooting / support** (the journey once, then the checks on the same stops: "is it publishing? → stop 1; right ID? → stop 1; footage for that time? → stop 2"). Map each goal in the request ("what to configure", "what to check") to a named scene.

## Writing the narration
- Conversational, second person, short sentences (8–16 words). Read it aloud.
- **Pace: 2.6–3.0 words per second** with Kokoro `af_heart` (measured 2.6, 2.6 and 3.0). **Budget at 2.8.**
- **Word budget** (counts the pauses the voice step adds):
  `words = (target_s − 0.5 lead − 2.0 tail − 0.6 × (scenes − 1)) × 2.8`
  e.g. 80 s with 11 scenes → (80 − 2.5 − 6) × 2.8 ≈ **200 words**. Count before voicing; a 225-word script ran 95 s.
  Number-heavy scripts (many figures, units) speak slower: budget at 2.6.
  **After voicing, check the length** (`starts.tsv` last start + duration + 2): off by ≤ 8% → re-voice with `join_narration.py --speed` (0.92–1.08; delete the wavs first; it buys about half its nominal change, so 1.08 ≈ 4% shorter); more → add or cut a sentence where a beat needs it, never pad with filler.
- One scene = 1–3 sentences = one idea = 5–11 s.
- Say numbers the way people say them; write units in words for TTS ("micrograms per cubic metre").
- Every sentence should give the picture something to do on a specific word. Mark those words: they become animation cues.
- Spell acronyms for TTS the way they are spoken: "A-Q-I", "P-M two point five" if the voice garbles them. Listen to check.
- End on the takeaway sentence, said once, plainly. No "thanks for watching".

## Technical audiences (developers, engineers)
Narrate the idea in plain words ("the device proves who it is by signing the request with its own key"); put the exact strings on screen as code cards (`POST /v2/register/mac/{mac}`, `X-Sig: HMAC(K_device, body)`). Don't read headers, paths or hex aloud. Name each step with a number the picture also shows ("Step one: register").

## `SCRIPT.md` format (also used by the voice step)

```
s1	Your phone says the air quality index is 149. But no sensor ever measured 149.
s2	A monitor tracks up to eight pollutants...
```
One line per scene: `id<TAB>text`. Keep the file as `assets/vo/script.tsv` too; `scripts/join_narration.py` reads it.
