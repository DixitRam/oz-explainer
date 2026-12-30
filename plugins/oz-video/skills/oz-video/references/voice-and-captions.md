# Stage 5 — Voice, timing and captions

The narration is the clock. Build it first, measure it, then animate to it.

## 1. One command
```bash
python3 <skill>/scripts/join_narration.py .        # run it in the background; write the generator meanwhile
```
It reads `assets/vo/script.tsv` and writes everything the build needs:
- `assets/vo/<id>.wav`: one clip per scene (local Kokoro, loaded once),
- `assets/narration.wav`: the clips joined, **0.5 s lead · 0.6 s between scenes · 2.0 s tail** (the gaps give the picture room for hand-offs), levelled to about −19 LUFS. Use this file as it is, in both engines: every browser plays `.wav`. Don't convert it.
- `assets/vo/starts.tsv`: `id<TAB>start<TAB>duration` per scene,
- `assets/transcript.json`: the script's own words with the times they are spoken, `{text, start, end}`,
- and it prints the words that were heard differently from the script.

About 1–1.5 min for a 60–90 s film. After a script edit, run it again: only changed lines are voiced. First time on a machine: `setup.sh` (makes `~/.venvs/kokoro`). Other voices: `--voice` (`npx hyperframes tts --list`).

**Your own voice or ElevenLabs:** save it as `assets/vo/<id>.wav` and run the same command; clips it didn't make are kept, never overwritten.

## 2. Pronunciation
You can't listen, so read the list it prints. A word heard wrong ("Postgres" → "posters") is a word said wrong: respell it in `script.tsv` ("Post-gress", "A-Q-I", "P M ten", "Oy-zom") and run the command again. Ignore harmless differences (digits vs words, hyphens, brand names already respelled). One respelling round is enough. A human, if present, can listen once.

## 3. Word times
An animation that belongs to the word "eight" starts at that word's `start` (or 0.05–0.15 s before, for entrances that must be visible as the word is heard): `hf_helpers.Project.cue("eight")`. Numbers above twelve appear as digits ("24"); `cue("twenty-four")` and `cue("24")` both find it. A mark in the cue picks the word that has it: `cue("zero,")`.

Captions show the script's words, so only your **respellings** need a map: `fixes.json`, passed to `captions.py --fix`, e.g. `{"Oy-zom": "Oizom", "A-Q-I": "AQI", "P M ten": "PM10"}`. It holds for every re-voice.

## 4. Captions (on by default)
Grouping that read well: break a caption group at **punctuation, or 5 words, or a pause > 0.15 s**. Each group fades in 0.1 s at its first word − 0.05 s, out 0.1 s before the next group (or its last word + 0.1 s). Bottom centre, y ≈ 950 of 1080, 40 px bold, ink on a soft halo of the ground colour (or the style's caption treatment: black boxes in Vox, tape strips in mixed media). `scripts/captions.py` produces the groups as JSON for the build.

Captions stay inside the 80% title-safe box and never cover the thing being explained: move key visuals up (keep the lower 15% for captions).

**Key phrases in the picture** (`composition.md` §Key phrases): drop the bottom caption groups that say the same words at the same moment, so nothing is written twice. Everything else that is spoken keeps its caption. Example: `examples/scene-changes/gen.py`.

## 5. Music and sound
A film over ~15 s feels empty without a bed and small sounds on visible actions (pops, slides, whooshes, highlighter swipes). If a licensed/generated bed and SFX pack are available, mix the bed at −24 to −28 dB under the voice and put SFX on the exact frames of the actions. If none is available, say so in the delivery note; don't invent a source.

Sound rules: only on an action the viewer can see, and not on every one; soft taps, paper and pops instead of clicks and booms; **−15 to −20 dB** (TSVG `<sfx vol="0.10–0.18">`), a little louder only for the one or two biggest moments. Music may start on the key moment instead of at 0:00 and may stop dead for a "but…".
