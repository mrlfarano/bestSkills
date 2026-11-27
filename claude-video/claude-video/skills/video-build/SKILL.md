---
name: video-build
description: Build the video described in VIDEO.md (or video.md) as a plain HTML/CSS/JS page, with the music from the brief, and serve it in a browser player where the user can play and scrub it. It doesn't render an MP4. Three.js, GSAP, Lottie and similar libraries are allowed; Remotion and other frameworks are not. Work is checked by measuring the page (DOM geometry, fonts, timings, music), never with screenshots. Use when someone says "build the video", "build it from the brief", "make the video from video.md", "let me preview / play / scrub the video", or a video.md is approved and the next step is building. When the build passes, it hands off to the video-review skill, which opens the review. Not for rendering, and not for small tweaks to an existing build (use the video-fixer agent).
---

# Video build

The input is the brief (`VIDEO.md` / `video.md`). The output is a folder, `video/`, holding a page that **is** the video: a fixed-size stage drawn by `render(t)`, the brief's music, and a player bar to play and scrub it. It's served locally and the user opens the link.

## Hard rules

1. **Plain HTML, CSS and JS only.** No Remotion, no React, no bundler, no `npm install`, no build step. If the brief's build notes name Remotion or another renderer, ignore that and log it under "Decisions made during build".
2. **Libraries are allowed** (three.js, GSAP, Lottie, d3, Pixi and others), vendored at a pinned version into `video/vendor/`. Read [references/libraries.md](references/libraries.md) before using one.
3. **Don't render.** No frame capture, no MP4/WebM, no ffmpeg encode of the video. ffmpeg and ffprobe are only used here to inspect the music.
4. **Don't take screenshots to check the work.** No `--screenshot`, no `Page.captureScreenshot`, no Playwright `screenshot()`, no opening PNGs of the page. Check by measuring, with `scripts/measure.mjs` (below). Anything that only an eye can judge (texture, how light falls on a 3D surface, image quality) goes on a list for the user to check in the player.
5. **Every frame is a pure function of time.** `render(t)` sets everything from `t`: no CSS transitions or `@keyframes`, no `setTimeout`/`setInterval`/rAF loops, no `Date.now()`, no `Math.random()` (use `M.random(seed)`). That makes scrubbing exact, and it's what lets an ffmpeg render later capture frame N on its own.

`<skill>` below means this skill's folder: `.claude/skills/video-build`.

**Requirements:** Node 22+ (the scripts use its built-in WebSocket), Google Chrome (or set `CHROME_PATH` to Chrome, Chromium or Edge), and ffmpeg/ffprobe. Check `node --version` first; if it's older than 22, stop and tell the user.

## Workflow

### 1. Find the brief

Look for `video.md` in the project root, in any letter case (`ls | grep -i '^video\.md$'`). If there isn't one, stop and suggest the `video-brief` skill. If its status line doesn't say `approved`, ask once whether to build from it anyway.

### 2. Read

- the whole brief
- the `slop-video-patterns` skill, all of it
- [references/libraries.md](references/libraries.md), if the brief uses 3D, canvas, Lottie or any library

### 3. Music

The track is in the brief's §10 Sound → Source.

- **The path exists:** use it. A track the brief composed in code lives in `video-brief/music/` (`soundtrack.wav`, made from the score `music.json`); use it like any other file.
- **The score exists but the WAV doesn't:** regenerate it with `node .claude/skills/video-brief/scripts/make-music.mjs video-brief/music/music.json`.
- **It says "to find", or the file is missing:** ask the user for the file in a plain message. Don't compose, choose or download a different track on your own: the music was settled with the brief (only download a URL the user gives you). If no track is coming, build with `music: null`, carry on, and say so in the hand-off. The measure report will flag it.

Inspect it:

```bash
ffprobe -v error -show_entries format=duration:stream=codec_name,sample_rate,channels -of default=nw=1 "<music>"
ffmpeg -hide_banner -nostats -i "<music>" -af ebur128=peak=true -f null - 2>&1 | tail -14   # I (LUFS), true peak
```

- Copy it into `video/assets/`. Chrome plays mp3, m4a/aac, wav, ogg and flac. Convert anything else (aiff, for example) to `.m4a` with ffmpeg, and keep the original where it is.
- **Preview volume:** `10^((−14 − I) / 20)`, capped at 1, goes in `VIDEO.music.volume`. Proper loudness normalisation happens at render time, not now.
- **Beat grid:** take the BPM, the first downbeat and the hit timecodes from the brief. For a composed track they're exact: the score's `bpm`, and its `lead` is the first downbeat. If the brief gives a BPM without a first downbeat, find where the sound starts (`ffmpeg -i <music> -af silencedetect=n=-50dB:d=0.1 -f null - 2>&1 | grep silence_end | head -1`) and log it as a build decision. Snap every cut to the grid with `M.beatTime(n, bpm, offset)`.
- **Length:** if the track is longer than the video, set `VIDEO.music.offset` (the track time at video 0) so the brief's final hit lands on the last frame (S-A4). If the brief doesn't say where to cut in, use `offset = 0` and fade nothing. If the track is shorter than the video, flag it to the user and don't loop it silently.

### 4. Scaffold `video/`

Use `video/` at the project root, unless the brief names another folder.

```
video/
  index.html     from <skill>/templates/index.html: fill in the title, font links and one element per beat
  styles.css     palette and type tokens, layout
  video.js       window.VIDEO: beats, music, render(t), optional ready / inspect
  assets/        music, logos, screenshots, footage, fonts (copied from the brief's §11 paths)
  vendor/        pinned third-party libraries, if any
```

**Don't create, copy or read `motion.js` and `player.js`.** `index.html` references them as `motion.js` and `player.js`, and `serve.mjs` (and the review and render scripts) serve them straight from `<skill>/templates/`. The `M` helpers you can call are listed in step 5; open `templates/motion.js` only if you need a signature that isn't clear from there. The one cost: `video/` only plays through these scripts, not from an arbitrary static server.

`ls` every asset path in §11. A missing asset gets the brief's fallback, and the gap goes in the hand-off.

### 5. Build

**`video.js` defines `window.VIDEO`:**

```js
const {tween, interp, spring, cubicBezier, ease, random, beatTime, clamp, lerp} = window.M;
// tween(t, t0, t1, v0, v1, easing = ease.out)      clamped outside t0..t1
// interp(t, [times], [values], easing | [easings])  keyframes
// spring(t, {stiffness, damping, mass})             0 → 1, t = seconds since it started
// cubicBezier(x1, y1, x2, y2) → easing fn; ease.out / ease.inOut / ease.in / ease.linear
// random(seed) → [0, 1); beatTime(n, bpm, offset) → seconds
const beats = [ // mirrors §5 exactly: contiguous, in seconds, last end === duration
  {id: '1', start: 0, end: 2.5, label: 'Terminal'},
  {id: '2', start: 2.5, end: 6.0, label: 'Deploy'},
];
window.VIDEO = {
  width: 1920, height: 1080, fps: 30, duration: 24,
  beats,
  music: {src: 'assets/<track>', offset: 0, volume: 0.71},
  render(t) { /* set visibility per beat, then call the active beat's function with t - beat.start */ },
  // ready: Promise.all([...]),  // fonts for canvas, models, textures, Lottie JSON
  // inspect(t) {...},           // canvas/WebGL only: see references/libraries.md
};
```

Throw at load time if the beats aren't contiguous or don't add up to `duration`.

**The DOM contract**, which the player and the measurer depend on:

- The stage is `<div id="stage" data-video-root>`. The player sizes it to `width × height` and scales it to fit the window. Lay everything out in **video pixels** (`px` at the video's resolution). Never use `vw`/`vh`, or `%` of the window.
- Each beat's outermost element has `data-beat="<id>"`, and that wrapper stays fully visible for its whole beat. Animate its children, not the wrapper, so measured beat starts are exact.
- Text is real DOM text: no text drawn in canvas, no text converted to SVG paths, no text in images. That keeps it crisp (S-T7) and measurable. Typing effects slice the string by `t`. Put `data-measure-id="<name>"` on text whose content changes over time, so it's tracked as one element.

**From the brief, exactly:**

- §7: palette as CSS custom properties with the exact hex values. Type: family, weight, px size and tracking from the type table. Load the fonts (Google Fonts `<link>`, or `@font-face` pointing at `assets/fonts/`). The measurer flags any face that falls back.
- §8: motion values are the brief's own. Write `cubic-bezier(a,b,c,d)` as `M.cubicBezier(a,b,c,d)`, springs as `M.spring(t, {stiffness, damping, mass})`, and keep the stagger and hold durations.
- §5 and §6: copy verbatim, timings to the frame. Hard cuts switch beat visibility at `beat.start`. A match cut shares one element across the two beats and transforms it.
- §12: the slop guardrails and `S-Z` additions. Apply the slop list's "Instead" column whenever a scene reaches for a default.

When the brief leaves a gap, take the closest decision in the brief and append it to the brief's §13 "Decisions made during build" (use the Edit tool).

### 6. Serve

Start the server in the background. It supports Range requests, which Chrome needs to seek the audio:

```bash
node <skill>/scripts/serve.mjs video 8080
```

Wait for its `Serving … at http://localhost:<port>/` line; it moves to the next free port if 8080 is taken. Then check that the music answers a Range request with `206`:

```bash
curl -sI -H 'Range: bytes=0-99' http://localhost:<port>/assets/<track> | head -1
```

### 7. Measure, fix, repeat

One command does everything: the frame-exact sweep for violations and beat starts, plus a layout dump of the moments you pick. Don't split it into separate runs.

```bash
node <skill>/scripts/measure.mjs http://localhost:<port>/ --step 1 --safe <§7 margin> --min-font <§7 smallest size> \
  --at <moments, e.g. 0.4,2.3,2.9> --out video/.measure/report.json
```

- Work from what it prints. Don't Read `report.json`: it holds every sampled frame and is far larger than the summary.
- `--at` moments: choose where the motion has settled, the middle of each hold, and just before each cut.
- `--safe` takes one number, or `top,right,bottom,left` (for example `220,64,380,64` for 9:16 platform UI).
- It runs headless Chrome over the DevTools protocol (no npm packages), seeks every few frames and reports by slop ID:
  - text too small (S-T3), outside the safe area (S-C7), in a corner (S-C2), overlapping (S-T4)
  - text on screen too briefly for its word count (S-T1), or too many words at once (S-T2)
  - more than two typefaces (S-T5), and fonts that failed to load (FONT)
  - fade-only entrances (S-M1) and stretches of more than 4 s with no change (S-M5)
  - glow shadows (S-D1), backdrop-filter glass (S-D5), full-frame gradients (S-C1/S-D4), pure #000/#FFF (S-L1)
  - broken images (ASSET), beats that start away from their declared time (BEAT)
  - music that's missing, fails to load or is too short (MUSIC), and page errors
- With `--step 1`, beat starts are checked to the frame against §5, so the cuts land on the music grid.

From the same output, check each beat against the brief with numbers instead of pictures. For every `--at` moment, compare:

- text, word for word, against §6
- family, weight and px size against §7 Type
- colours against the palette hex (the report gives `rgb()`)
- positions against §7 Layout and the style frames. Read the style frames' HTML source in `video-brief/frames/` for their exact px values; don't open the PNGs.
- `inspect` numbers (camera, projected object boxes) against the brief's camera notes

Collect every problem from one run (violations and mismatches together), fix them all, then re-run. Don't re-run after each single fix. On a re-run, narrow the dump to what you changed: `--at <only those moments> --beat <ids>` (or `--area x,y,w,h`) prints just those elements, while the sweep still covers the whole video. Repeat until the violation list is empty and every moment matches. A violation can stay only when the brief overrides that pattern by name. Say so in the hand-off.

### 8. Hand off to review

Don't end your turn with just the build link. When the measurements pass, **invoke the `video-review` skill in this same session.** It makes a contact sheet, checks the whole video from it, and opens review round 1 in the browser, where the user leaves notes or approves. The MP4 is rendered there, and only after approval.

Carry these into the round-1 message that `video-review` sends:

- **What was measured**, the final result (violations: none, or each remaining override and why), and the beat starts compared with §5.
- **What measurement can't judge**, as a short list for the user to look at in the viewer.
- **Build decisions and gaps:** missing assets, music questions, anything logged in §13.
- **The plain player**, for watching without the review tools: `http://localhost:<port>/` (add `?t=12.5` to open at a moment). Controls: Space plays and pauses; ←/→ step one frame; Shift+←/→ jump 1 s; `[` and `]` jump to the previous or next beat; `L` loops; `M` mutes. The server keeps running in the background; say how to stop it.
