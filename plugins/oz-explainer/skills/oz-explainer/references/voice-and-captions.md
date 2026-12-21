# Stage 5 — Voice, timing and captions

The narration is the clock. Build it first, measure it, then animate to it.

## 1. TTS per scene (local Kokoro through HyperFrames)
```bash
# one-time: a venv with kokoro-onnx + soundfile, then point HyperFrames at it
python3 -m venv ~/.venvs/kokoro && ~/.venvs/kokoro/bin/pip install -q kokoro-onnx soundfile
export HYPERFRAMES_PYTHON=~/.venvs/kokoro/bin/python

npx hyperframes tts "text" --voice af_heart -o assets/vo/s1.wav     # voices: npx hyperframes tts --list
```
`scripts/join_narration.py` does all scenes from `assets/vo/script.tsv` and joins them. Voice per scene keeps re-takes cheap: fix one line, regenerate one file.

Pronunciation: agents can't listen, so **run `scripts/check_pronunciation.py <proj>`**: it transcribes every scene clip and diffs it against the script. A word heard wrong ("Postgres" → "posters") is a word said wrong: respell it in `script.tsv` ("Post-gress", "A-Q-I", "P M ten", "Oi-zom"), delete that scene's wav, re-run `join_narration.py` (only missing clips are re-voiced). Ignore harmless differences (digits vs words, hyphens). Never fix by editing audio. A human, if present, can listen once as well.

Better voices (ElevenLabs, a recorded human) drop in at this step; nothing downstream changes as long as the files are WAV per scene.

## 2. Join with deliberate gaps
Layout that worked: **0.5 s lead · scene clips separated by 0.6 s silence · 2.0 s tail.** The gaps give the picture room for hand-offs. `join_narration.py` writes:
- `assets/narration.wav` (mono 24 kHz is fine), and
- `assets/vo/starts.tsv` — `id<TAB>start<TAB>duration` per scene. Scene hosts in the build start from these numbers.

## 3. Word timestamps
```bash
npx hyperframes transcribe assets/narration.wav --json      # writes transcript.json (Parakeet if installed, else whisper)
# better accuracy: npx hyperframes models install parakeet
```
It writes `transcript.json` next to the audio, i.e. `assets/transcript.json`: a list of `{text, start, end}`. ASR writes numbers as digits ("8", "24"); `hf_helpers.Project.cue("eight")` handles that. These are the cue times: an animation that belongs to the word "eight" starts at that word's `start` (or 0.05–0.15 s before, for entrances that need to be visible as the word is heard).

Check the transcript against the script: ASR mis-hears numbers and jargon ("subindex", "meter", "11" for "111"). Keep a fix map (`fixes.json`, passed to `captions.py --fix`) so captions show the script's words with ASR's times. Keys may be several words to merge an ASR split (`{"hazo sense": "HazoSense"}`), and a value `""` drops a word.

## 4. Captions (on by default)
Grouping that read well: break a caption group at **punctuation, or 5 words, or a pause > 0.15 s**. Each group fades in 0.1 s at its first word − 0.05 s, out 0.1 s before the next group (or its last word + 0.1 s). Bottom centre, y ≈ 950 of 1080, 40 px bold, ink on a soft halo of the ground colour (or the style's caption treatment: black boxes in Vox, tape strips in mixed media). `scripts/captions.py` produces the groups as JSON for the build.

Captions stay inside the 80% title-safe box and never cover the thing being explained: move key visuals up (keep the lower 15% for captions).

## 5. Music and sound
A film over ~15 s feels empty without a bed and small sounds on visible actions (pops, slides, whooshes, highlighter swipes). If a licensed/generated bed and SFX pack are available, mix the bed at −24 to −28 dB under the voice and put SFX on the exact frames of the actions. If none is available, say so in the delivery note; don't invent a source.
