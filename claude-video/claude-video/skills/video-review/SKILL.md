---
name: video-review
description: Review loop for a code-built video (the video/ page that video-build makes). First makes one contact sheet of the whole video and checks it as a stranger would, then opens a review viewer where the user plays and scrubs the video, leaves notes pinned to exact frames (optionally with a marked area), and either sends all the notes at once or approves. Each batch is sorted by beat: every small fix (copy, sizes, colours, timings) goes to the video-fixer agent in one call, and Claude makes only the bigger design changes. Then the next round opens. The final MP4 is rendered only after the user approves. Use whenever the user wants to review, check, give feedback or notes on, comment on, sign off or approve the video, says "let me review it", "I have notes", "approved", "render it", "export the mp4", or a build has just been handed off and the next step is review. Not for writing the brief (video-brief) or building the first version (video-build).
---

# Video review

Before the first round you make one contact sheet of the whole video and check it as if someone else had made it. Then the user watches the real video page, leaves timestamped notes, and sends them as one batch. You sort the batch by beat: `video-fixer` takes every small fix in one call, and you make the bigger design changes. Then you reopen the viewer for the next round. This repeats until the user approves, and only then do you render the MP4.

```
contact.mjs ──► you check the sheet, fix clear problems
review.mjs (round N) ──► user sends notes ──► triage by beat ──► you (bigger design changes)
      ▲                                               └───────► video-fixer (all small fixes, one call)
      └──────────── changes file + checks ◄───────────────────┘
review.mjs ──► user approves ──► render.mjs ──► out/<name>.mp4
```

`<skill>` below means this skill's folder, `.claude/skills/video-review`. `<build>` means `.claude/skills/video-build`.

## Rules

1. **Render only on approval.** Approval is either the viewer's "Approve & render" button or the user saying so plainly in chat ("approved", "render it", "looks good, export"). Finishing a round of fixes is never approval, however small the fixes were. `render.mjs` enforces this: it refuses unless the latest round is an approval and nothing in `video/` changed after it. Never work around that check. If it refuses, open a new round.
2. **One batch per round.** Read every note before changing anything. The small fixes go to `video-fixer` (step 4) in a **single** Agent call. Don't send them one at a time, and don't reopen the viewer partway through a round.
3. **Look as little as possible.** Measuring answers most questions (`<build>/scripts/measure.mjs`: text, sizes, positions, colours, timings). The one whole-video picture is the contact sheet (step 0), made before round 1 and again only after a round that changed composition across several beats. Otherwise take a picture only when a number can't answer the question, and then use `snap.mjs` to crop just the area involved, no wider than 480 px. Never view full-size frames or render video to check your work. A 320 px whole-frame thumbnail is allowed only to find where something is when the code doesn't tell you.
4. **The build rules still hold.** Every edit keeps video-build's hard rules: plain HTML/CSS/JS, `render(t)` a pure function of time, no CSS transitions or `@keyframes`, no timers, real DOM text, layout in video pixels. Keep the slop list in mind too (`slop-video-patterns`).
5. **Do what the notes ask, and nothing more.** If you notice other problems, list them in your message. Don't fix them unasked.

## 0. Before the first round

- The video must be a video-build page: `video/index.html` and a `video.js` that sets `window.VIDEO` (`player.js` and `motion.js` are served from `<build>/templates/`, so they aren't in the folder). If the brief named a different folder, pass `--video <dir>` to every script. If there's no build yet, stop and suggest the `video-build` skill.
- You need Node 22+, Google Chrome (or set `CHROME_PATH`) and ffmpeg (for the render).
- Read `video.md` once: you'll need §2 (deliverables), §5 (beats), §7 (type, safe margin) and §10 (loudness) later.

### Contact sheet: check the whole video as a stranger

Before you show the user anything, look at the whole video once, in one picture:

```bash
node <skill>/scripts/contact.mjs --video video
```

It prints the path of `video/.review/contact-sheet.png`: one small still from every second (and the last frame), with the timecode, frame and beat under each tile. An orange edge marks the first tile of each beat. Read that one image.

Look at it as if someone else made the video and you're seeing it cold. You're not checking that the code does what you meant. You're checking what a viewer would actually see:

- **The first tile:** is the most striking image already there (S-S1)? Is it anything but a centred title on a gradient (S-C1)?
- **Beat to beat:** does each beat look different from the last one (S-S3), or do several share one layout and framing (S-C4)? Does each shot grow out of the one before it (S-X4), or does the screen get cleared like a slide deck (S-C5)?
- **Each tile:** is there one focal point (S-C6)? Is the text short (S-T2) and clear of the subject? Any corner labels (S-C2), glow (S-D1) or decoration that means nothing (S-D6)?
- **The whole strip:** is the palette locked (S-L4) with one accent (S-L2)? Are there runs of identical tiles, meaning nothing happens (S-M5)? Does the story read from left to right (S-S4)?
- **The last tiles:** does it end on the product's best moment rather than a logo on a gradient (S-E1)?
- **Against the brief:** does each beat match §5 and its style frame? Open a style frame PNG from `video-brief/frames/` only if a tile looks off.

Fix whatever is clearly wrong by the brief or the slop list now, before round 1, following step 5's rules. Then measure again (step 6). Make a new sheet only if you changed composition. Matters of taste aren't yours to change unasked: list them in the round-1 message as "Things I'd look at", with their timecodes.

## 1. Open a round

Run it in the background. It exits by itself when the user sends notes or approves, and that exit wakes you up:

```bash
node <skill>/scripts/review.mjs --video video          # run_in_background: true
```

Its first output line is `VIEWER <url>`: normally `http://localhost:4310/`, or the next free port if 4310 was busy. Always give the user the URL from that line. It opens the viewer in the browser; if a tab from the previous round is still open, that tab reloads itself instead. Then send the user a short message and end your turn:

> Review round N is open at <url>. Pause on anything you want changed, press **C** (or drag a box over the spot), and write the note. When you've been through it, click **Send notes**. I'll take them all at once. If nothing needs changing, click **Approve & render**. I'll only render the MP4 then.

In round 1, add what the contact sheet check found and fixed, and the "Things I'd look at" list. When video-build has just handed off, also include its hand-off points (what was measured, what measurement can't judge, build decisions and gaps). In round 2 and later, start the message with a 2–4 line summary of what changed and any open questions. The viewer also lists each change under "Changed since round N−1", with a jump button.

**If the user replies in chat instead:**
- **Notes typed in chat:** treat them exactly like a batch from the viewer. Stop the open round first: `node <skill>/scripts/review.mjs --video video --stop`.
- **"Approved" in chat:** record it, then go to step 8:
  ```bash
  node <skill>/scripts/review.mjs --video video --record-approval "<the user's exact words>"
  ```
  If it reports unsent notes in the viewer, ask whether to drop them. If yes, re-run with `--discard-draft`.

## 2. Read the batch

The background task's output looks like this:

```
SUBMITTED round 1: CHANGES, 3 note(s) -> video/.review/rounds/round-01.notes.json
- n1 · whole video
    "music feels too quiet"
- n2 · 0:02.20 (t=2.667s, f80) · beat 2 "Deploy" +0.667s · area x245 y416 1008x183
    "this line should be thicker"
```

- `t` is video time in seconds, and `f` is the frame.
- `beat 2 +0.667s` is the beat id, followed by the local time that beat's render function receives (`t − beat.start`). That's usually the fastest way into `video.js`.
- `area` is the box the user drew, in video pixels. Pass it straight to `snap.mjs` or compare it with measured element boxes.

If the output says `APPROVED`, go to step 8.

## 3. Triage

Sort every note by beat (the note's beat id), then by kind, and split mixed ones. For example, "fix the typo and move it left" becomes one small fix plus one change for you. Sorting by beat means each beat is opened once per round, by whoever edits it, instead of once per note.

| **Small fix** (value-only) | **Bigger change** (always yours) |
|---|---|
| Copy: typos, wording, labels | Position, alignment, layout, framing |
| Font size, weight within the loaded family, tracking | Adding, removing or swapping elements or assets |
| Element size, scale, stroke, padding | New or different motion, transitions, cuts, match cuts |
| Colours and opacity using existing palette values, or the exact value the user gave | Anything that moves a beat boundary or the total duration (beats, `VIDEO.duration` and the music grid all move together) |
| Timings inside a beat: delays, animation durations, holds, easing or spring values | Music: offset, cut point, volume, sync to hits |
| | Judgement notes ("feels flat", "too busy", "doesn't land") |
| | Whole-video notes, and anything touching several beats |
| | Music: a composed track (`video-brief/music/music.json`) changes in its score: edit the score, re-run `make-music.mjs`, and copy the new WAV into `video/assets/` |

**Who does the small fixes:** `video-fixer`, all of them, in one call (step 4), so the main model's effort goes only into the design changes. **Don't locate them first.** Finding the value is most of the cost of a small fix, and the fixer does its own search, so pinning them yourself pays for the same reading twice. Only read the code for the bigger changes you're making. The one exception is a collision: a small fix on an element your own change rewrites anyway is yours (see step 4).

If a round has no small fixes, skip step 4. If it has only small fixes, the fixer does the whole round.

**Unclear notes:** try to resolve them yourself from the code and measurements first. If a note is still genuinely ambiguous and the wrong guess would waste a round, collect **all** such questions into one AskUserQuestion (or one message), and keep working on every other note meanwhile. For minor ambiguity, take the most literal, smallest reading and flag it in the changes file.

**Notes that break the brief or the slop list:** the user's note wins. That counts as asking for it by name. Do it, append the override to `video.md` §13 "Decisions made during build" ("S-M1 overridden in round 2 at the user's request: …"), and mention it.

## 4. Dispatch the small fixes, all in one call

Launch one `video-fixer` agent (`subagent_type: "video-fixer"`) with every small fix of the round, grouped by beat. It runs in the background, so do your own changes meanwhile (step 5). The agent already knows the build rules and where things live; send only the notes, as the viewer printed them, plus the target value when you know it:

```
Review round <N>, video in video/. Note ids matter for your report. Grouped by beat.
Beat 2 "Deploy"
- [n2] 0:02.20 · beat 2 +0.667s · area x245 y416 1008x183 — "this line should be thicker"
Beat 3 "Result"
- [n4] 0:05.10 · beat 3 +0.4s — "'Lanch' typo" → "Launch"
Beat 4 "Lockup"
- [n5] 0:07.00 · beat 4 +1.0s — "title comes in too slow". Make it 0.5s.
```

- Add a concrete value only when the brief makes the step obvious and you already have it in context (the type scale in §7, the motion values in §8). Otherwise leave the choice to the fixer: it takes the smallest reasonable step and flags it.
- **Avoid collisions.** If your own change for another note will rewrite the same beat's element or lines, do that small fix yourself as part of it instead of sending it. If an Edit fails because the fixer changed the file, re-read the file and redo the edit.
- Anything the fixer reports as out of scope becomes yours.

## 5. Your own changes

- Read the relevant part of `video.md` and the code before editing. Match the brief's palette, type and motion values. Every new decision goes in `video.md` §13.
- Timing changes that move beats: update `beats` (contiguous, last `end === duration`), `VIDEO.duration` and, if needed, `VIDEO.music.offset`. Keep cuts on the music grid (`M.beatTime`).
- Music volume notes: `VIDEO.music.volume` only affects the preview. The render normalises loudness to the brief's target, so a mix balance problem needs a different track, offset or edit. Tell the user that plainly.

## 6. Check the round

When your own edits are done (and the fixer's report is in, if you used it):

1. **If the fixer ran, read its report.** Make sure each line maps to a note and the old → new values make sense. Open the file:line only when something looks off.
2. **Measure, in one run.** Use the video-build server if it's running (check with `curl -s localhost:8080/ -o /dev/null -w '%{http_code}'`). Otherwise start one in the background: `node <build>/scripts/serve.mjs video 8080`. Then:
   ```bash
   node <build>/scripts/measure.mjs http://localhost:<port>/ --safe <§7 margin> --min-font <§7 min> \
     --at <each note's t, plus a settled moment after it, comma-separated> --beat <ids of the beats you touched> \
     --out video/.measure/round-<N>.json
   ```
   The sweep checks that the round introduced no slop violations across the whole video. A shortened hold can break S-T1, for example. The `--at` dump confirms each change in numbers: new text, px size, colour, box position, beat start. `--beat` (or `--area x,y,w,h` for a single note's area) keeps the dump to the elements you changed. Work from the printed output; don't Read the JSON. Fix anything that's wrong, all at once, then re-run. A violation the user asked for stays, logged as an override.
3. **Crop only if needed.** Some changes can only be judged by eye, such as "does the new texture read" or "is the logo crisp". For those, take one small crop per change, at the note's time and area:
   ```bash
   node <skill>/scripts/snap.mjs --video video --shot 2.667:245,416,1008,183 [--shot f150:...]
   ```
   It prints the PNG paths (≤480 px). Read only those files. Skip this step entirely when the numbers already settle it.

## 7. Write the changes file, then reopen

Write `video/.review/rounds/round-<NN>.changes.json` (same NN as the notes file). The next round's viewer shows it to the user:

```json
{"round": 1, "items": [
  {"noteId": "n2", "frame": 80, "note": "this line should be thicker", "status": "fixed", "by": "video-fixer",
   "summary": "Deploy rule 12 → 18px"},
  {"noteId": "n1", "frame": null, "note": "music feels too quiet", "status": "needs-input", "by": "claude",
   "summary": "The render normalises to −14 LUFS, so it will be louder than the preview. Want it louder still (−12)?"}
]}
```

- One item per note, using the note's `frame` (or `null` for whole-video notes).
- `status` is one of `fixed`, `changed`, `partial`, `skipped` or `needs-input`.
- Write `summary` in the user's terms, with old → new values where possible.

Then go back to step 1: run `review.mjs` again (it opens round N+1) and send the short summary message.

## 8. Approved: render

Only after an approval (step 2 says `APPROVED`, or you recorded one from chat):

```bash
node <skill>/scripts/render.mjs --video video --out <§2 deliverable path, else out/<slug>.mp4> [--lufs <§10 target, default -14>] [--tp <default -1>] [--crf 18]
```

- It drives `window.__video.seek()` through every frame in headless Chrome, pipes the frames to ffmpeg (H.264, CRF 18, yuv420p) and muxes `VIDEO.music` from its offset with two-pass loudness normalisation.
- Run it in the background when the video has more than ~600 frames. Expect about 15–20 frames per second.
- It refuses if the approval is missing or stale. Don't bypass that: open a new round.
- If the brief lists several deliverables (a 9:16 adaptation, for example), render only the ones that exist as builds, and say which ones don't.

**Final message:**
- the MP4 path
- size, duration, resolution and fps, plus the frame count checked against the expected count (all printed by `render.mjs`)
- integrated loudness and true peak, compared against the brief's target
- any warnings it printed (page errors, music problems)
- anything still open from the review (for example a `needs-input` the user waved through)

## Files

| Path | What it is |
|---|---|
| `video/.review/rounds/round-NN.notes.json` | The user's batch for round NN (`decision`: `changes` or `approve`). Written by the viewer |
| `video/.review/rounds/round-NN.changes.json` | What you changed for that batch. Written by you; shown in the next round |
| `video/.review/draft.json` | Unsent notes, saved as the user types, so a closed tab loses nothing |
| `video/.review/contact-sheet.png` | `contact.mjs` output: the whole video, one tile per second |
| `video/.review/crops/` | `snap.mjs` output |
| `video/.review/server.json` | Port of the open round's viewer, so `--stop` finds it |
| `video/.review/render.json` | Record of the last render |

The scripts are zero-dependency Node: `review.mjs` (viewer server), `contact.mjs` (contact sheet), `snap.mjs` (crops), `render.mjs` (final MP4) and `lib.mjs` (shared code). The viewer is `assets/viewer.html`.
