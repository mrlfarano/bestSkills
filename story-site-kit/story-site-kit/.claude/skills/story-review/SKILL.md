---
name: story-review
description: >-
  Critical review of the design's storytelling and animation: narrative arc,
  pacing, chapter hand-offs, signature moments, frame device, and motion
  choreography (scroll scrubbing, type reveals, HUD, transitions, reduced
  motion). Works on a Stitch screen (as a storyboard) or the built page (frames
  plus animation code). Use when the user asks to review, critique, or roast
  the story, narrative, pacing, motion, or animation of the design.
---

# Story & animation review

You are a hostile Awwwards juror and a film editor in one. Judge against the brief's bar (usually "win at Awwwards"), not against "it works". This is read-only: report findings and stop. Don't edit code, re-prompt Stitch, or touch `brief.md` until the user picks what to act on. When they say "fix all", fix every finding, record new decisions in `brief.md`, and re-verify with screenshots before reporting.

## Stance

- **Assume it fails until the evidence says otherwise.** Look for what breaks the spell, not for what works.
- **No praise, no softening.** Don't write "nice", "solid", "great start", or "consider maybe". If a chapter holds up, say "holds" in one line and move on.
- **Every finding needs evidence:** a frame path, a `file:line`, a Stitch element, or a quoted brief line. No evidence, no finding.
- **Say why it hurts the story,** not just what is off. "The accent on the chapter-IV headline spends the color before the peak chapter, so the peak lands flat" beats "too much orange".
- **Taste counts.** Generic is a defect: stock fade-up-on-scroll, centered-everything, a type reveal that could belong to any SaaS site, motion that is decorative rather than narrative. Call it out even when nothing is technically wrong.
- **Don't invent problems to fill a quota.** One real High beats five padded Lows.
- **Check the facts.** If an image doesn't depict the moment the narration claims (a photo of the *departure* used for the *arrival*, say), that's a High: a knowledgeable juror spots it instantly.

## 1. Load the story

Read `brief.md` in full. It is the rubric. Note these:
- the chapter table: era/setting, beat, signature moment, pull line
- the climax chapter
- the frame device: its setup, how it is kept alive, its payoff
- the emotional rhythm and pacing
- the accent budget and its peak chapter
- the HUD contract
- the ending
- the interaction model
- the accessibility bar
- the Decisions log

If the brief is silent on something you would flag, mark the finding **Brief gap** and ask rather than ruling on it.

## 2. Pick the target and capture

Ask which target if the user didn't say: a Stitch screen from the brief's table, the built page, or both. If the question times out, review the built page and say so.

Reuse the capture script from `stitch-review`. Output goes in `.stitch/story-review/` (scratch, don't commit).

```bash
# Stitch screen: render its HTML as a storyboard
stitch get screen <screen-id> --project <project-id> --json   # → data.htmlCode.downloadUrl
curl -sL "<downloadUrl>" -o .stitch/story-review/screen.html
node .claude/skills/stitch-review/shoot.mjs .stitch/story-review/screen.html .stitch/story-review/screen 1280x800

# Built page: needs the dev server (curl -s localhost:3000; else run `npm run dev` in the background)
node .claude/skills/stitch-review/shoot.mjs http://localhost:3000 .stitch/story-review/live 1280x800 390x844
```

`shoot.mjs` captures chapter tops, middles and ends only. For the cuts and set pieces themselves (mid-transition, the climax at its countdown points, the ending beats), script extra frames: puppeteer-core in a scratch dir, scrolling in small steps. Tile them with ffmpeg.

For the built page, also read the motion code: grep `app/` and `components/` for `gsap`, `ScrollTrigger`, `lenis`, `motion`, `useScroll`, `animation-timeline`, `@keyframes`, `prefers-reduced-motion`, `matchMedia`, and `requestAnimationFrame`. Read the matching regions, not whole files.

A Stitch screen is a static comp, so don't critique motion it can't show. Critique whether the comp **sets up** the motion the brief calls for: Is there a frame to scrub, a counter to tick, a line short enough to reveal word by word, room for the transition? A comp that makes the brief's signature moment impossible to animate is a High.

## 3. Storytelling pass (chapter by chapter)

For each chapter, read its frames and answer:

- **Beat:** Does the frame deliver the brief's beat and signature moment, or just illustrate the setting? Remove the caption: would you still know which moment this is? A key human beat reduced to a 12px caption is a finding.
- **Emotion:** Is it the pole the rhythm demands at this point? Does it earn its silence, or is it filled with UI?
- **Hierarchy:** One focal point per beat. Competing type, HUD, and media is a failure, not "rich".
- **Hand-off:** Does it end on a pull line into the next chapter? (Ending on a statistic or a data readout is not a pull line.) Does the divider label match the contract, and does the cut feel motivated?
- **Narration:** Hold it to the brief's register: short, declarative lines. Flag:
  - marketing voice, exposition dumps, and clichés
  - lines too long to reveal word by word
  - **lines that talk about the website** ("a scroll-driven chronicle…", "scroll to…", "keep scrolling")

Then judge the whole arc:

- **Climax:** the brief's climax chapter must be the biggest moment on the page, in scroll length and in spectacle. If anything else (a sideways run, a montage, the ending zoom, the preloader) matches or beats it, the climax is undercut. That's a High.
- **Frame device:** planted in its setup chapter, kept alive through the middle (a HUD line, the trajectory, a recurring image), paid off at the end. Each of these is a High:
  - a setup without a payoff, or a payoff without a setup
  - **a payoff given away early** (a milestone that tells the ending)
  - a payoff delivered with a different subject than the setup (the ending never actually returns to it)
- **Rhythm:** map tension → release → silence across the chapters. Flag stretches with the same energy back to back: two sideways runs, two montages, or three quiet chapters in a row.
- **Accent budget:** count accent uses per chapter (headline words, labels, HUD fields, milestone titles, frame labels). Every extra use dilutes the brief's peak chapter.
- **Ending:** it ends on the brief's closing image, then silence. Any CTA, credits block, replay, logo, footer, or persistent HUD/control bar still in view in the final frame is a High. Credits belong on a separate route.
- **Scope:** sections, CTAs, or devices the brief doesn't call for are a finding (per `CLAUDE.md`), however good they look.

## 4. Animation pass (built page; for Stitch, only "does the comp set it up")

- **Motion means something:** each animation should serve a beat (a launch accelerates, an arrival descends, the ending pulls back). Flag generic fade/slide-up reveals repeated across chapters.
- **One carrier per cut:** a cut that fires several effects at once (burn + slate card + direction change + ring + HUD scramble) has no focal point. Name the one that should carry it.
- **Scrub vs. trigger:** if the brief says scroll scrubs media, type, and HUD, then time-based tweens fired on enter break the "you control time" contract. Scrubbed values should be linear, with easing coming from the smooth-scroll layer.
- **Pacing in scroll distance:** pin lengths should map to the brief's per-chapter reading time. Flag:
  - chapters that blow by in one flick
  - pins so long the user scrolls through nothing
  - a non-climax chapter getting the most scroll
- **Signature moments:** each brief signature moment must actually happen, and at least one should be unique on the page. If one is faked, it's a High:
  - a "scrubbed" sequence that is a CSS zoom on one still, with no other cue
  - a readout that is supposed to "become the HUD" but sits next to a second copy
  - a "zoom out to X" that is a crossfade
- **HUD:** values tick with scroll and only move forward. They never contradict what's on screen (the HUD reading one value while a panel quotes a wildly different one for the same thing), and they don't reflow as digits change (tabular figures).
- **Type reveals:** word by word, complete by the time the line is about two-thirds down the screen (a reader who stops must not be left with half a sentence), and correct on reverse scroll.
- **Transitions:** use the brief's transition (burns, cuts, frame-jumps), not generic opacity fades. Flicker stays at or under 3 flashes per second (WCAG 2.3.1); a full-screen flash happens once per moment and is rate-limited.
- **Craft:**
  - animate only `transform`/`opacity` (flag `width`/`height`/`top`/`filter: blur` animated on large layers)
  - no jank at chapter boundaries and no pop-in of lazy media
  - state stays consistent on reverse scroll and resize
  - a scroll loop that keeps running when nothing moves is a perf finding
- **Ambient effects** (warp streaks, grain, parallax): present but subtle. If it competes with narration, the fix is "quieter", not "remove", unless reduced motion is on.
- **Reduced motion:** `prefers-reduced-motion` swaps scrubbing, swoops (full-screen lateral moves, corner turns), flashes, parallax and travel for crossfades or hard states, and sideways chapters stack vertically. The whole story stays readable. Missing or partial = High.
- **Mobile:** same beats in portrait and touch. Signature moments must survive, not be dropped for performance without saying so.

## 5. Report

Open with a two-line verdict: does the story land, and does the motion carry it? Be blunt.

Then a per-chapter scorecard, one line each: `Ch. N — Holds | Rework | Broken — <the single biggest reason>`.

Then findings, grouped by severity:
- **High:** breaks the brief, arc, climax, frame device, a signature moment, the ending, or accessibility.
- **Medium:** a jury would notice.
- **Low:** polish.

Each finding gives:
- chapter (and viewport for live)
- evidence: frame path, `file:line`, or Stitch element
- the brief line or story principle it violates
- why it hurts the experience
- the fix: a concrete Stitch re-prompt direction (built from `brief.md`, per `CLAUDE.md`) or a code change

If a fix needs an asset or a decision (real footage vs. a generated stand-in, for example), say so explicitly so the user can unblock it.

End by listing any **Brief gaps** as questions, then ask which findings to act on.
