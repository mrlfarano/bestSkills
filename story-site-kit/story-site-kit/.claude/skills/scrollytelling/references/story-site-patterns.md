# Story-site patterns (proven on a previous build)

These patterns build a multi-chapter, Awwwards-style story page from a Stitch master screen and `brief.md`. They are subject-agnostic: swap in your chapters, images, and HUD fields. Shown for Next.js App Router + Tailwind v4, but the mechanics are plain DOM and CSS.

## Architecture

- **Server markup, one client loop.** `page.tsx` renders every chapter as plain markup: `Chapter`, `Stage`, `Headline`, `Divider`, `Caption`. A single `"use client"` component (`journey.tsx`) owns *all* scroll logic in one `requestAnimationFrame` loop. Don't scatter scroll listeners or per-component observers.
- **Section contract in code.** Use `<section id="ch-N" data-chapter=N data-…HUD fields…>`; journey reads HUD state from these attributes so `page.tsx` is the single source. Dividers are `[data-divider][data-tone="r g b"]` with a label in the form `A → B · x → y`. The review script keys off the same contract.
- **Stage plus content overlay.** Each chapter is `section.relative` → a `[data-stage]` that is `sticky top-0 h-svh overflow-hidden bg-…` (image, vignette, anchor), followed by `div.relative.z-20.-mt-[100svh]` holding the narration that scrolls over it. Sections get explicit `min-h-[Nsvh]` so pin length = pacing.
- **Stacking.** Stages carry no z-index (sticky creates its own stacking context). Fixed overlays are layered: canvas z-5 < ring z-10 < content z-20 < burn z-30 < HUD z-40 < grain z-50. Dividers carry *no* z-index, so a stage entering later in the DOM can slide over them.

## Anchors: land an overlay exactly on a feature of a photo

Set `object-position: X% Y%` to the feature's fractional position in the image. With `object-fit: cover`, that feature then sits at the *same fraction of the viewport* at every aspect ratio. Put an invisible `[data-anchor]` at `left: X%; top: Y%` inside the stage: it lands on the feature on every device without measuring the image. To move the subject sideways on desktop (headline left, subject right), offset the image container and the anchor by the same CSS variable (`--shift`), and mask the leading edge.

## The loop (`journey.tsx`)

```ts
const clamp = (v, lo = 0, hi = 1) => (v > lo ? (v < hi ? v : hi) : lo); // NaN → lo (Firefox can report innerHeight 0)
frame(now) {
  raf = requestAnimationFrame(frame);
  lenis?.raf(now);                       // smooth scroll driven from the same loop
  const H = innerHeight; if (!H) return;
  // preloader … then idle skip: everything is a pure function of scroll + viewport
  if (launched && settled && scrollY === last.y && H === last.h && innerWidth === last.w) return;
  // READ all rects first, then WRITE (no layout thrash)
}
```

- **Stage layout top**, computed without touching transforms: `top = r.top > 0 ? r.top : Math.min(0, r.bottom - S)`, where `r` is the section rect and `S` is the stage height (measured on resize).
- **Handoff:** `k` = the last stage with `top <= 0.5`, `next = k+1`; `t = (clamp(-top_k/S) + clamp((S - top_next)/S)) / 2`; `active = t < .5 ? k : next`.
- **Section progress** for CSS: `--p = clamp(-r.top / (r.height - H))`, written on each section. Scrubbed CSS reads `var(--p)` directly. Keep easing out of scrubbed values; the smooth-scroll layer supplies the feel.
- **Settled:** the ring is within 0.1 px of its target and `|velocity| < 0.05`. The loop then does no reads or writes at all.

## Match-cut ring (the carrier through every cut)

A single fixed element. Its target = lerp(anchor[k], anchor[next], ease(t)) in *pinned-stage coordinates* (anchor rect minus its own stage rect, so transforms cancel out). Lerp position, scale (`anchorWidth / base`), and color (`--rc`, from `data-ring-color` on each section) the same way. Smooth with `cur += (target - cur) * 0.16`. A per-chapter variant (`data-ch` on the ring) can switch on extras: pulse rings, a shimmering dot. **Reduced motion:** snap to `anchor[active]` and dip opacity by `1 - sin(πt)` instead of travelling.

## Transitions

- **Film burn:** one fixed overlay, `mix-blend-screen`, gradient colored by `rgb(var(--tone))` from the divider being crossed, `opacity = sin(πt) * 0.6`, and a 1 s two-step flicker (stays under 3 flashes/s).
- **Corner turn (vertical → sideways):** for a `data-axis="x"` section, write `transform: translate3d(top*W/S px, -top px, 0)` to its stage while `0 < |top| < 1.5S`. It stays pinned vertically while entering from the right and exits to the left. Turn this off under reduced motion.
- **Sideways track:** inside the pinned stage, use `.h-track { width: panels*100vw; transform: translateX(calc(var(--pan) * (var(--panels) - 1) * -100vw)) }` with `--pan: clamp(0, (p - .06)/.88, 1)`, so the run holds still briefly at each end. Add parallax `.h-layer`s at `--depth` 0.2/0.55. Skew the track only, by velocity (cap at 6°).
- **Hard-cut montage:** stack the frames in one stage. JS sets `data-frame` from section progress, with no transition (a cut). Give the hero frame the longest window and a slow pull-out. On each cut, add a 140 ms "frame-jump" (`translate: 0 -10px → 0`). Reduced motion: a 0.3 s crossfade.

## Narration

- **Word reveal:** split words into `.w` spans with `--i` and `--n`. CSS: `--o: clamp(0, calc(var(--p) * var(--n) - var(--i)), 1); opacity: var(--o); transform: translateY(calc((1 - var(--o)) * .35em))`. Write `--p` per headline: `clamp((H*.95 - top) / (H*.3))`, so the line is complete by ~65% down the screen. For sideways headlines, use the left edge instead.
- **Rhythmic reveal:** quantise `--p` to whole words and fire a one-shot effect per new word (restart a CSS animation with `classList.remove → offsetWidth → add`).
- **Pull line:** a smaller `.display.pull-line` closes every chapter.
- **Voice:** never address the website ("scroll to…", "keep scrolling"). Use a wordless cue (a falling hairline) instead.

## HUD

- Values come from the section's `data-*`; distance-like values interpolate on a log scale through the cut: `exp(lerp(log a, log b, t))`. **Never go backwards.** When the story jumps back in time, show a non-numeric label.
- `tabular-nums` + mono so digits never reflow. On chapter change, run a short glyph-scramble "decode" (setInterval, about 350 ms). Skip it under reduced motion.
- A **second line for the frame device** (its own value, shown only from its setup chapter onward) keeps the payoff alive.
- **Preloader → HUD:** lock scroll with `html[data-loading]:has([data-counter]) { overflow: hidden }`. The `:has` keeps other routes unaffected. When loading completes, FLIP-clone the hero counter into the HUD slot (translate + scale, ~750 ms) and hide the HUD value until the clone lands. Never show two copies.
- **Ending:** set `--quiet` 0 → 1 over the last ~25% of the final chapter; the HUD, rail, and grain fade (`opacity: 1 - var(--quiet)`; `:focus-within` restores it for keyboard users).

## Set pieces

- **Launch moment:** add `html[data-ignite]` for 1.5 s, with one shake keyframe and one radial flash from below.
- **Arrival / climax (e.g. a descent):** `scale(1.6 → 1)` scrubbed by `--dp` (arrival progress) with a countdown on the same curve. Dust gradient opacity rises over the last third. `data-near` adds a 2 px step judder. At zero, one flash (`data-touch`, rate-limited to one per 1.2 s), and if sound is on, a 2 s hush. Then ~35svh of nothing moving before the line lands.
- **Turn + pull-back ending:** beat 1 shows the frame-device image with its feature parked at the final anchor point. A whip (`--turn` 0 → 1 over ~8% of the chapter) slides it out left while the home image slides in from the right; set `overflow: hidden` on the incoming layer, because its zoomed child would otherwise spill over beat 1. Then `scale(1 + 11·z³)` around the anchor, plus a real photo disc (background-size/position cropped to the subject) scaling down to a pixel and fading into the ring's dot.
- **Warp field:** a canvas of about 120 star streaks against the direction of travel, at most ~30% white and 80 px long, visible at any scroll speed and blank at rest. When asked to tone it down, make it subtler; don't delete it.

## Smooth scroll

`new Lenis({ autoRaf: false, lerp: .085, anchors: true })`, then `lenis.stop()` during the preloader and `lenis.start()` at launch, `lenis.raf(now)` at the top of the loop, and `destroy()` on unmount. Import `lenis/dist/lenis.css`. Don't create it at all under reduced motion.

## Contrast & legibility

- `.scrim`: `linear-gradient(90deg, rgb(0 0 0/.86), rgb(0 0 0/.78) 65%, rgb(0 0 0/.45) 88%, transparent)`, solid `rgb(0 0 0/.8)` below `md`. Put it behind every headline or caption over a photo.
- Accent words inside `.display` get `text-shadow: 0 0 1px #000, 0 0 12px rgb(0 0 0/.9), 0 2px 28px rgb(0 0 0/.65)`.
- Chips and labels: `bg-black/75–85` with neutral-300 text. Nothing below neutral-400 over imagery. Tap targets ≥ 44 px (pad small labels with `py-4`).

## Reduced motion matrix

| Effect | Reduced |
|---|---|
| Scrubbed zoom/push-in, descent, pull-back, parallax, skew | off (`transform: none`) |
| Sideways track | stacks vertically (`section[data-axis=x]` height auto, stage not sticky, panels `100svh`) |
| Corner turns, ring travel | off; ring snaps and dips |
| Flashes (launch, contact, burn), warp, dust, judder, frame-jump | off |
| Word reveals, intro | fully shown |
| Montage cuts, ending turn | 0.3 s crossfade / scroll-linked opacity |
| Smooth scroll, HUD decode | off |

## Assets & credits

Real or archival assets go in `public/archive/`; generated stand-ins go in `public/images/` and are labelled as such. Add a `/credits` route linked from the HUD footer, so the ending stays clean.

## Verify (do this before every report)

Install `puppeteer-core` in a scratch dir (not the repo) and point it at the system Chrome. Scroll in small steps (scroll-linked state needs intermediate frames) and screenshot:
- each chapter at p = 0, .5, 1, and inside each cut
- the climax at countdown points and at contact
- the ending beats
- the same set with `emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])`
- at 1280×800 and 390×844

Log `pageerror`s. Tile the frames with `ffmpeg … -vf "scale=…,tile=CxR"` and look at them. Then run `stitch-review`'s `shoot.mjs` for overflow, contrast, and tap-target metrics at 1920/1280/768/390.
