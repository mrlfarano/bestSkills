# Stage detail

The prompts below are what each stage is equivalent to, written out the way they were given
by hand the first time this workflow ran. Substitute the URL, length and aspect. They are
here so you can see the level of direction each stage needs — a vaguer version of any of them
produces a vaguer film.

---

## Stage 1 — plan, review, lock

> Make a 30-second 16:9 product demo video of this app, which is running at `<URL>`. Music
> only, no voiceover. Before you make anything, read the code and pull the brand: the colour
> variables, the fonts and the SVG illustrations. Then show me a style brief and a shot list
> with timings. `<the hero route>` is the hero moment. Show an HTML report at the end so I
> can easily verify the direction you're going for. The HTML viewer should be a place where I
> can add comments for the agent as well. Once I approve, lock that as a file.
>
> Plan it like a premium launch film, not slides: one idea per shot, the camera always
> moving, and cuts that happen in the middle of a move instead of fades. Think in shots like
> these: a close-up that pulls back to reveal the page, the collection laid on a tilted plane
> the camera glides across, big crops of a detail page with a large cursor, one close-up
> button press, the hero interaction assembling piece by piece with a push-in, a pull-out to
> a wall of results, and the wordmark to finish. For the feel, aim for Anthropic's
> "Introducing Claude Design" film and Linear's "Introducing Linear Agent", and download
> HyperFrames' cloud-render launch from its showcase to see how it cuts.

Then: `check the comments` → `revise in the form of comments` → `lock it`.

**Gate.** Nothing renders before the lock. A 30-second film takes hours to build; an
unreviewed plan spends all of them on the wrong film.

---

## Stage 2 — film the shots

> Approved. Film each shot on the list at 1920×1080, 60fps. Wait for every image to load
> before recording, and add a visible cursor that glides to each click. For the close-up and
> big-crop shots, zoom into the page itself while recording instead of cropping the
> full-width footage later, so they stay sharp. Show me a few frames from each clip before
> moving on.

### `shots.json`

```json
{
  "base": "http://localhost:3000",
  "width": 1920, "height": 1080, "fps": 60,
  "background": "#efe7d6",
  "cursorFill": "#f7f2e7", "cursorStroke": "#26231a",
  "demoLabel": "DEMO CHECKOUT",
  "shots": {
    "01": {"route": "/", "seconds": 3.5},
    "07": {"route": "/checkout", "seconds": 4.0,
           "setup": {"route": "/build",
                     "script": "(async () => { await film.ready(); film.button('Add to bag').click(); await film.sleep(300); return 'ok'; })()"}}
  }
}
```

`setup` is optional: it reaches a state the shot needs (a filled cart, a signed-in session)
in the recorder's throwaway profile before the shot's own route loads.

### `shot-program.js`

One expression, evaluated twice per take — `window.captureMode` is `'prepare'` first, then
`'perform'` — with `window.captureShot` set to the shot id. `prepare` runs before the clock
is frozen: load assets, set the opening camera. `perform` runs on the virtual clock and
returns when the shot is over.

```js
(async () => {
  const shot = window.captureShot;
  const open = {                                  // opening pose per shot
    '01': () => film.poseAt(960, 400, 1.6),
    '02': () => film.poseAt(500, 700, 1.0),
  }[shot];

  if (window.captureMode === 'prepare') {
    await film.ready();
    film.raster = 1.6;            // the LARGEST zoom this shot reaches — set before setCamera
    film.setCamera(open());
    film.showCursor();
    return {prepared: shot, raster: film.raster};
  }

  await film.begin();
  if (shot === '01') {
    await film.camera(open(), film.poseAt(960, 540, 1.0), 3.2);
  }
  if (shot === '02') {
    await film.glide(() => film.button('Olivar Coat'), .6);
    await film.camera(film.pose, film.poseAt(1200, 520, 1.25), 1.4);
  }
  return film.finish(JSON.parse(document.getElementById('shot-seconds')?.textContent || '0') || 3.5);
})()
```

Helpers: `film.ready()`, `film.settle()`, `film.camera(from, to, seconds)`,
`film.poseAt(x, y, z)`, `film.pageBox(el)`, `film.glide(el, seconds, click)`,
`film.showCursor()`, `film.type(selector, text)`, `film.setInput()`, `film.button(name)`,
`film.labelDemo()`, `film.begin()`, `film.finish(seconds, checks)`.

Record, review, re-take:

```sh
node $SKILL/scripts/record-frames.mjs --dir <shots dir> --shot 01           # writes shot-01/take-01.mp4 + -frames.jpg
node $SKILL/scripts/record-frames.mjs --dir <shots dir> --shot 01 --take 02 # a re-take never overwrites
node $SKILL/scripts/record-frames.mjs --dir <shots dir> --shot 01 --static  # diagnostic: hold the opening pose
```

Copy the chosen take of each shot to `selected/shot-NN.mp4` with its frame sheet, write a
one-line "why this take" table in `README.md`, and serve the directory with
`python3 -m http.server` for review.

**Gate.** Shot 01 goes to the user before any other shot is recorded. A framing mistake
caught on shot 01 costs one take; caught on the render it costs the film.

---

## Stage 3 — build and render

> Now build the video in HyperFrames from the locked plan, using the hyperframes-keyframes
> and hyperframes-animation skills. Like the Claude Design film, isolate the one component
> each shot is about on the site's own background and move the camera around it. Picked cards
> lift toward the camera with a growing shadow while the rest dim, then grow into the next
> page. Typing gets a punch-in on the field that follows the caret and pulls out on the
> button press. Use the site's real SVGs and font files, one soft shadow, one easing style,
> and cut mid-move on the music beats instead of fading. Render at 60fps, check frames from
> every shot, and fix any shot that sits still, zooms on empty space or has small text before
> you show me.

Review notes arrive as timecodes — `0:13–0:14 it waited too long before the zoom`,
`0:11 the hero panel should be centred, not off to the side`, `0:02–0:04 there's a still
frame after the page loads — pan the camera instead`. Each is a keyframe edit. Re-render the
one shot, re-check its frames, then re-render the film.

Finish with `npx hyperframes check` and a frame pass over the whole render.

---

## Stage 4 — music

`/find-music` does this. The prompt that produced that skill, if you want to rebuild or
extend it:

> Create a skill called find-music that picks and fits stock music for a product
> demo video. When it runs, it should:
> 1. Read the site's brand (colour palette, fonts, the tone of the copy) and the video's shot
>    list pacing, and turn that into a music brief: mood, genre and a tempo range. Explain the
>    reasoning in one line.
> 2. Search Mixkit's free stock music by matching the brief to its category pages (classical,
>    piano, calm, peaceful, ambient, lounge). Skip the fashion, luxury and elegant tags;
>    they're mostly house.
> 3. Read one category page, shortlist 3 tracks with a one-line reason each, and pick the best.
> 4. Download only that one mp3. Trim it to the video's length with a fade out, line the scene
>    cuts up with its beat, and normalise loudness to −14 LUFS with a −1 dB true peak.
> 5. Write a credits file with the track name, artist, link, Mixkit licence and download date.
>
> Never download more than one track per run, and never save tracks inside the skill folder.

Left to itself an agent picks a track it likes and the film and the music ignore each other.
The brief and the beat grid are what make the cut feel scored rather than soundtracked.

---

## Failures this workflow already hit

| Symptom | Cause | Fix |
|---|---|---|
| Footage shakes; zooms drift off what the plan asked for | real-time screen recording of a moving camera | `record-frames.mjs` — frozen clock, one screenshot per virtual frame |
| Close-ups look soft | cropping the full-width recording afterwards | zoom in-page; `film.raster` set to the shot's largest z before the first `setCamera` |
| A shot pops as it starts | an image decoded after recording began | `await film.ready()` in `prepare` |
| The agent delivers one long clip instead of separate shots | the stage ask got read as "make the video" | one file per shot under `shot-NN/`; the film is Stage 3's job |
| An opening shot sits still for a beat | camera parked while the page loads | pan through the load instead of holding |
| A transition lands "all of a sudden" | cut with no shared element across it | match the outgoing element's position and scale into the incoming shot |
| Hero element sits off to one side | composed at page coordinates, not frame centre | `film.poseAt(box.cx, box.cy, z)` from `film.pageBox(el)` |
