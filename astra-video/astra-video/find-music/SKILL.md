---
name: find-music
description: Pick and fit free stock music from Mixkit for a product demo video. Reads the site's brand (palette, fonts, copy tone) and the shot list pacing, writes a music brief, shortlists tracks from one Mixkit category page, downloads exactly one mp3, trims it to the video length with a fade out, lines the scene cuts up with its beat, normalises to -14 LUFS / -1 dBTP, wires it into the composition and writes a credits file. Use when asked to find, pick, add or fit music / a soundtrack for a demo or promo video.
---

# find-music

Helper: `music.py` in this folder (Python 3 stdlib + `ffmpeg`/`ffprobe`). Run it as
`python3 <this skill dir>/music.py ...`.

## Hard rules

- **One download per run.** Only `music.py fit` downloads, and you call it for a single track id. Never
  fetch any other `.mp3` (no previews, no "let me listen to the other two"). If the fit comes out wrong,
  re-run `fit` with the same `--track` and `--out`: it reuses the saved mp3 instead of downloading again.
  Picking a different track means a new run the user asks for.
- **Never save tracks inside this skill folder.** `--out` goes in the project (see step 4); the script refuses
  paths under the skill dir.
- Only categories: `classical`, `piano`, `calm`, `peaceful`, `ambient`, `lounge`. Never the fashion, luxury or
  elegant tags: they are mostly house.

## 1. Music brief

Read, don't guess:
- **Palette**: colour tokens in the global CSS / Tailwind theme (e.g. `app/globals.css`).
- **Fonts**: `next/font` imports in the root layout, `font-family` tokens.
- **Copy tone**: hero and section copy in landing/content components (a few headlines and a paragraph, not
  every file).
- **Shot list**: `videos/*/DIRECTION.lock.json` is the shot list when it exists — `spec.duration_seconds` and
  each shot's `start`. Otherwise find it (files named like `shot*`, `storyboard*`, `scenes*`, a HyperFrames
  composition's `data-start`/`data-duration` clips, a Remotion composition's `durationInFrames`/`fps` and
  `<Sequence from=...>`, or a markdown table). Extract total length in seconds and every cut time in seconds.
  No shot list found → ask the user for length and cuts; don't invent them.

Turn it into a brief:
- **Mood** from palette + copy: muted neutrals, ivory, black, serif display type, restrained copy → poised,
  intimate, understated. Saturated/bright colours, bold sans, exclamatory copy → upbeat, bright.
- **Genre** → category: serif/editorial/heritage → `classical` or `piano`; minimal/airy/wellness → `calm`,
  `peaceful` or `ambient`; warm, social, evening → `lounge`.
- **Tempo** from mean shot length `L`: `L ≥ 4 s` → 60–80 BPM, `2.5–4 s` → 75–100 BPM, `< 2.5 s` → 95–120 BPM.

Output the brief as: `Mood · Genre (category) · BPM lo–hi`, then **one line** of reasoning tying palette, type,
copy and pacing to it.

## 2–3. Search and shortlist

Pick the single category that best matches the brief and read that one page:

```
python3 music.py list <category>
```

Prints `id  m:ss  name — artist  [tags]` for each track on the page, plus the page URL. Read only this output;
don't open other categories unless this page has no track that is long enough.

Shortlist **3** tracks, one line each on why it fits (mood/instrument tags vs the brief, tempo feel, and
length ≥ video length — tracks are never looped). Drop anything with drums/house/hip-hop tags when the brief is
calm. Pick the best one and say why it beats the other two.

## 4. Download and fit (one call)

Output dir: next to the video's source/shot list if it lives in the project (e.g. `<video dir>/music/`),
otherwise `<project root>/music/`.

```
python3 music.py fit --page <category page URL> --track <id> \
  --duration <video seconds> --cuts "<cut1>,<cut2>,..." --bpm <lo>-<hi> --out <dir>
```

It downloads the one mp3, writes `MUSIC_CREDITS.md` (step 6), then:
- detects tempo within `--bpm` and the beat phase;
- chooses a start offset and a playback rate within ±4 % so the beat grid lands on the cuts;
- trims to `--duration`, 3 s fade out (`--fade`), two-pass `loudnorm` to -14 LUFS / -1 dBTP;
- writes `music-<name>-fit.wav` (48 kHz / 24-bit) and prints JSON with `bpm`, `beat_confidence`, `rate`,
  `start_s`, `mean_cut_offset_ms`, `beat_snapped_cuts`, `integrated_lufs`, `true_peak_dbtp`.

Then line the cuts up:
- `beat_confidence < 2` → the track has no clear pulse; keep the original cuts and say so.
- Otherwise, if `mean_cut_offset_ms > 40`, update the shot list's cut times to `beat_snapped_cuts` (keep the
  total length) so scenes change on the beat. Show the before → after times. If the shot list isn't an editable
  file, give the snapped times to the user instead.
- Tempo detected outside the brief or at half/double feel → re-run `fit` with a corrected `--bpm` (no new
  download).

Check `integrated_lufs` is -14 ± 0.5 and `true_peak_dbtp` ≤ -1.0. If not, report it.

## 5. Put it in the video

A fitted wav sitting in `music/` is not music in the film. Wire it into whatever renders the video:

- **HyperFrames** — copy the fitted wav to the project's `assets/music.wav` and add one line to
  `index.html`, `data-duration` being the video length:

  ```html
  <audio id="music" src="assets/music.wav" data-start="0" data-duration="30" data-media-start="0" data-track-index="10"></audio>
  ```

  Re-render. If you moved cuts to `beat_snapped_cuts`, move the timeline's cut points to match before
  rendering — the point of the fit is that picture and beat change together.
- **A finished mp4 with no audio track** — mux it, no re-encode of the picture:

  ```
  ffmpeg -i <video>.mp4 -i <fit>.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest <video>-music.mp4
  ```

Confirm the output actually carries audio (`ffprobe -show_streams`) before reporting it done.

## 6. Credits

`MUSIC_CREDITS.md` in the output dir holds track name, artist, link (category page + mp3 URL), licence
(Mixkit Stock Music Free License, https://mixkit.co/license/#musicFree) and download date. Confirm it exists
and matches the chosen track.

## Report

Brief + reason line, the 3-track shortlist with the pick, output file path, cut changes, measured loudness,
the file the music was wired into, credits path. Nothing else.
