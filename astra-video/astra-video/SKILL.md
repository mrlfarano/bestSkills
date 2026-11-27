---
name: astra-video
description: Make a product demo / launch / promo video from a running app URL, end to end, under any model or coding agent. Installs what is missing (HyperFrames skills, agent-browser, ffmpeg), then plans the film, puts the plan on a commentable local review page, locks it, films each shot deterministically, builds and renders it in HyperFrames, and fits free Mixkit music to the cut. Use when the user gives a URL — "this is my link", "make a 30s demo of localhost:3000", "promo video of my site" — or asks to resume/redo any stage of such a video.
---

# astra-video

One input: a URL of a running app. Output: a rendered demo film with music, plus a locked
plan and per-shot clips the user approved along the way.

Model-agnostic: prompts, scripts and skills only. Whichever model and agent you are running
drives it. Routing in a model your agent doesn't have is optional — `references/model-setup.md`.

`$SKILL` below = this skill's directory. `$P` = the app's project root (where the URL is
served from). All work goes in `$P/videos/`.

## Run it

1. **Preflight** — `bash $SKILL/scripts/preflight.sh` (add `--check` to report without
   installing). Fix anything it flags before Stage 1. Only if the user wants a model this
   agent can't reach: `--model <id>`, then `references/model-setup.md`.
2. **Stages 1–5 below, in order.** Each ends at a gate. Two gates are the user's:
   **plan lock** (Stage 1) and **first shot** (Stage 3). Do not pass either without a reply.
   If the user said "auto" / "don't ask me", post the artefact, say what you'd change, and
   keep going.
3. Resuming: read `$P/videos/*/DIRECTION.lock.json`. It exists → Stage 1 is done. Never
   re-interview a half-built project.

Ask exactly one question before Stage 1, and only if the answer isn't already in the
request: **length, aspect, voiceover?** Defaults when the user waves you on: 30 s, 16:9,
music only. Everything else you infer from the site.

`references/stages.md` holds the prompt each stage is equivalent to, the gate wording, and
the failures this workflow already hit once. Read it when a stage misbehaves.

---

## Stage 1 — Plan, review, lock

Goal: a shot list the user has commented on and locked, before a single frame is rendered.

Read the app's code first — colour variables, fonts, real SVGs, copy tone, the routes worth
filming. Never invent UI; the site is the source. Pick the hero moment (the one interaction
the product is *for*) and give it the longest, most central block.

Plan it as a launch film, not slides: one idea per shot, camera always moving, cuts land
mid-move, no fades. Get references on the table — Anthropic's *Introducing Claude Design*,
Linear's *Introducing Linear Agent*, the HyperFrames showcase — and say in the plan which
cut belongs to which reference. References are how the agent learns the intended feel; a
plan with none drifts.

Write `$P/videos/<project>-review/`:

- `direction.json` — `{version, title, brand, spec:{duration_seconds,width,height,fps,audio,editing}, shots:[{id,start,end,title,route,idea,camera}]}`. Shot ids are `01`, `02`, …
- `report.html` — the plan as a page, in the site's own palette and fonts, with a still
  from each route. Every shot section carries the comment form from
  `references/review-contract.md`.
- serve it: `python3 $SKILL/scripts/review-server.py --root <that dir> --port 4318`

Give the user the URL. They comment per shot; comments land in `comments.jsonl`.

On "check the comments": read `comments.jsonl`, and reply **as a comment in the same file**
(`author: "agent"`, `reply_to: <their id>`) with the concrete revision you propose. Then
bump `direction.json`'s `version` and rewrite the affected shots.

**Gate — the user says lock it.** Write `DIRECTION.lock.json`: the direction plus
`approval` (their verbatim message, timestamp), `files_sha256` of `direction.json` and
`report.html`, and `status: "locked"`. From here the lock is the spec; a change to it needs
a new version and a new lock.

## Stage 2 — Film the shots deterministically

Goal: one clean clip per locked shot, so a bad shot costs one shot, not the film.

**Do not screen-record a moving camera.** That is what makes footage shaky and makes zooms
land somewhere other than the plan. Use the recorder in this skill: it freezes the page
clock and takes exactly one screenshot per virtual frame, so every frame is a distinct,
settled page state and the camera path is exact.

```
# $P/videos/<project>-shots/shots.json  — base URL, viewport, one entry per locked shot
# $P/videos/<project>-shots/shot-program.js — what each shot does on the page
node $SKILL/scripts/record-frames.mjs --dir $P/videos/<project>-shots --shot 01
```

`shots.json` and `shot-program.js` contracts: `references/stages.md` § Stage 2. The in-page
helpers (`film.camera`, `film.glide`, `film.type`, `film.poseAt`, `film.ready`) come from
`$SKILL/scripts/film-runtime.js`; the recorder injects them.

Three rules that keep the footage right:

- **Zoom inside the page, never crop afterwards.** `film.camera()` rasterises once at the
  shot's largest zoom and moves a compositor transform on top — sharp text, sub-pixel motion,
  no re-layout.
- **Wait for assets.** `await film.ready()` before the first frame: fonts resolved, every
  image decoded. A late image is a visible pop.
- **Cursor glides, then clicks.** `film.glide(el)` — clicks with no travel read as jump cuts.

Record shot 01, extract a 4-frame sheet (`ffmpeg`), show both.

**Gate — the user approves shot 01.** Then record the rest, put `selected/` (the chosen
take per shot, plus its frame sheet) behind `python3 -m http.server`, and hand over the URL.
Keep re-taking any shot they call out; takes are cheap, a rebuilt film is not.

## Stage 3 — Build and render in HyperFrames

Goal: the approved shots, as one film that moves.

Read the `hyperframes`, `hyperframes-keyframes` and `hyperframes-animation` skills — they
own the composition contract and the motion vocabulary; this skill does not restate them.

```
npx hyperframes init "videos/<project>-film" --non-interactive --example=blank \
  --resolution=landscape            # portrait for 9:16; landscape-4k / portrait-4k for 4K
```

Build `index.html` as one paused GSAP timeline. Carry over from the locked plan: isolate the
one component each shot is about on the site's own background and move the camera around it;
picked items lift toward the camera with a growing shadow while the rest dim, then grow into
the next screen; typing gets a punch-in that follows the caret and pulls out on the button
press. Use the site's real font files and SVGs. One shadow, one easing family. Cut mid-move
on the beat — never fade.

Render at the locked fps, pull frames from every shot, and fix — before showing anyone — any
shot that sits still, zooms on empty space, or shows text too small to read.

Review with timecodes. When the user writes `0:13–0:14 it waited too long before the zoom`,
that is a keyframe edit, not a rebuild. Then `npx hyperframes check` and a frame pass over
the whole render.

## Stage 4 — Music

`/find-music` (companion skill, `$SKILL/find-music/`). It reads the site's brand and the
locked cut times, briefs mood/genre/tempo from them, shortlists three Mixkit tracks from one
category, downloads exactly one, fits it to length, snaps the cuts to its beat grid, and
normalises to −14 LUFS / −1 dBTP.

Then wire it in: copy the fitted wav to `assets/music.wav` and add one line to `index.html`:

```html
<audio id="music" src="assets/music.wav" data-start="0" data-duration="30" data-media-start="0" data-track-index="10"></audio>
```

If it reports `mean_cut_offset_ms > 40` with `beat_confidence ≥ 2`, move the timeline's cut
points to its `beat_snapped_cuts` — same total length — and re-render.

## Stage 5 — Hand over

Report: the render path, the locked plan path, the track and its credits file, measured
loudness, and anything you changed after the last thing they said. Nothing else.
