---
name: stitch-review
description: >-
  Visually review the built landing page against its original Stitch screen and
  always check responsiveness, contrast, and text visibility. Screenshots both
  chapter by chapter, compares them, and audits the built page at desktop,
  tablet, and mobile sizes, even though the Stitch comp is desktop-only. Use
  when the user asks to review, QA, diff, or check the built site against
  Stitch, check fidelity to the design, responsiveness/mobile parity,
  contrast, legibility, or text readability.
---

# Stitch review

Compare the running page with the Stitch screen it was built from, then check that it holds up at other viewport sizes and that every line of text is readable. **Every review runs all three parts: fidelity, responsiveness, and contrast/text visibility.** The Stitch comp being desktop-only is never a reason to skip the mobile and tablet checks, and neither is a request phrased only as "compare with Stitch." This is read-only: report findings and stop. Don't edit code, re-prompt Stitch, or upload anything until the user picks what to act on. When they say "fix all", fix every finding, including Lows, then re-run this capture before reporting.

`shoot.mjs` (next to this file) drives local Chrome over the DevTools protocol, with no npm deps. For each viewport it does the following:
- **Captures** every `section#ch-N` (the brief's section contract): the top frame of each chapter, plus the middle and end frames of tall pinned or scrubbed chapters.
- **Writes** `<outDir>/<W>x<H>/ch-N-NN.png` plus `metrics.json`. The metrics cover sections found, divider labels (`A → B · x → y`), horizontal overflow and its offenders, text under 12px, and tap targets under 44px.
- **Measures contrast** on every frame. It re-captures the frame with all text hidden, then measures each text element's WCAG contrast against the real pixels behind it, using a near-worst (10th percentile) pixel.
- **Flags** text overlaps and text clipped by an overflow container.

Each viewport has deduplicated `lowContrast`, `textOverlaps`, and `clippedText` lists, each entry naming its frame. Per-frame detail is under `frames[]`. `unmeasurable` lists gradient or `background-clip: text` text for you to check by eye.

## 1. Pick the reference screen

Read `brief.md`, especially **Stitch designs**, the section contract, and **Platform & quality bar**. The reference is whichever screen the user names. If they don't name one, use the master screen the brief records. If the brief doesn't record one, ask which screen the page was built from, and add a `Built from:` line to the brief once they answer.

## 2. Capture

All output goes in `.stitch/review/`, which is scratch and shouldn't be committed.

```bash
# Reference: Stitch's HTML, rendered at its native desktop width
stitch get screen <screen-id> --project <project-id> --json   # → data.htmlCode.downloadUrl
curl -sL "<downloadUrl>" -o .stitch/review/reference.html
node .claude/skills/stitch-review/shoot.mjs .stitch/review/reference.html .stitch/review/reference 1280x800

# Built page: needs the dev server (curl -s localhost:3000; else run `npm run dev` in the background)
node .claude/skills/stitch-review/shoot.mjs http://localhost:3000 .stitch/review/live 1920x1080 1280x800 768x1024 390x844
```

Render the reference HTML rather than slicing Stitch's PNG. The PNG is one very tall image, often more than 20k px, while the HTML gives chapter-aligned frames at the same 1280 viewport as the live page. To compare quickly, tile frames with ffmpeg (`-vf "scale=640:-1"` + `hstack`, or `tile=CxR`).

**Capture-timing false positives** look like bugs but aren't. Look at that chapter's middle and end frames, or re-run, before calling one a bug:
- the first frame catching the preloader or the intro mid-fade
- the HUD showing the preloader value
- a word mid-reveal
- a stand-in screenshot of Stitch's full page showing the HUD's *end* state (Stitch renders it after the script runs)

## 3. Fidelity: live 1280 vs. reference 1280

Start with `metrics.json` and diff the structure.
- Is every chapter `ch-0`…`ch-N` from the brief present, in order, with `data-chapter`?
- Does each section carry its HUD-state `data-*` attributes, as the contract says?
- Is every divider label present?

A gap here breaks the section contract and is High severity.

Then Read the two sets of frames side by side, chapter by chapter (`reference/1280x800/ch-N-01.png` vs. `live/1280x800/ch-N-01.png`). Check:
- **Composition:** placement, scale, and cropping of the hero media, how much of the frame the type fills, and negative space. A deliberate, recorded deviation in `brief.md` (a pinned full-bleed stage instead of the comp's framed photo, for example) is Low with a note, not drift.
- **Type:** the brief's display face at monumental scale for narration, mono/sans for the HUD, plus weight, case, and tracking.
- **Color:** the brief's base, gradient bleed per the contract (no hard seams), and the accent on the same elements as in Stitch and within the brief's accent budget.
- **HUD:** every field present, values only move forward, and the progress marker advances. Chapter headers carry the HUD state the comp shows.
- **Signature moment:** the chapter's beat from the brief table is visible.
- **Comp details:** small HUD/telemetry lines the comp shows and the build dropped (they add texture). Low, unless the brief calls for them.

The Stitch screen is a static comp. Motion, reveal timing, and scrubbing aren't in it, so judge each beat's settled state. Flag design drift, not animation timing. If the reference itself breaks the brief, flag that separately (fix by re-prompting Stitch, per `CLAUDE.md`) rather than holding the code to it. If the build has deliberately moved past the comp (the brief records new decisions), note "Stitch out of date" once and offer to sync, instead of flagging every difference.

## 4. Responsiveness: 1920, 768, 390 (always run)

Never drop viewports from the live capture command. Stitch has only the desktop comp, so judge other sizes against the brief: **full mobile parity**, the same story adapted to touch and portrait framing. From the frames and `metrics.json`, check:
- **Horizontal overflow** (`horizontalOverflow`, `overflowOffenders`): any overflow at all is a bug.
- **Parity:** every chapter, divider, and HUD value from desktop exists on mobile. Fewer sections or labels counts as a parity break.
- **Monumental type:** fits the line with no clipping or mid-word breaks, and stays readable over the media. Wide display faces are the usual offenders.
- **Collisions:**
  - HUD panels, the progress rail, and narration must not overlap each other or cover the signature visual.
  - **Check 768 specifically.** Panels placed top-right at the `md:` breakpoint often collide with the chapter label at tablet width; move them with `lg:` instead.
- **Media:** portrait crops keep each chapter's subject (its anchor feature) in frame, and media isn't just letterboxed or squashed.
- **Text and touch:**
  - `textUnder12px` on mobile is advisory for HUD micro-type but a bug for narration.
  - `smallTapTargets` under 24px is a WCAG 2.5.8 fail; 24–44px is advisory. Small HUD toggles, like a sound button, are the usual offenders: pad them (`py-4`) rather than enlarging the text.
  - Visually-hidden skip links count as tiny tap targets and clipped text in the metrics. They're false positives if they're ≥44px when focused.
- **1920:** the layout doesn't strand content in a narrow column, and the type keeps scaling (a `clamp()` max that freezes headlines at 1280 sizes is a finding).

## 5. Contrast and text visibility (always run, every viewport)

Story sites are dark type over imagery throughout, so this matters in every chapter. Use each viewport's `lowContrast`, `textOverlaps`, and `clippedText`, and confirm every hit by Reading its `frame` before reporting it.
- **Contrast:** AA needs 4.5:1, or 3:1 for large text (≥24px, or ≥18.66px bold). The `need` field already applies this. Narration, chapter titles, and HUD values below threshold are bugs. Decorative or ghosted text can be intentional, so report it as Low and say why, rather than dropping it.
- **Mid-reveal false positives:** `opacity` < 1 usually means the frame caught a word-by-word reveal. It's only a bug if the settled state still fails. If the reveal completes too late for a reader who has stopped scrolling, that's a story-review finding.
- **Accent on warm or bright media:** accent-colored words over a same-hued photo (orange on a warm grade, for example) or over a bright subject can fall to ~1:1. Fix with a scrim behind the block plus a tight dark halo on accent words, or move the subject (not the type).
- **Text shadow:** `shadow: true` means the text relies on a shadow that the measurement removed. Judge it from the frame.
- **Media moving under text:** a ratio that passes in one frame and fails in another means the text sits on a changing part of the image. Fix it with a scrim, gradient, or repositioned text, not a new text color.
- **Dim greys:** neutral-500/600 text over imagery almost always fails. Lift it to neutral-300/400 on a `bg-black/75+` backing.
- **Overlaps:** text colliding with other text (the HUD over narration, a rail label over a title). Tightly leaded monumental type registers falsely, so only report what the frame shows.
- **Clipping:** text cut off by an `overflow` container. Reveal masks clip on purpose mid-animation, so only flag it if the settled frame is still cut.
- **Compare with the reference:** if the same issue appears in `reference/metrics.json`, the Stitch comp has it too. Flag it as a design issue (re-prompt Stitch) as well as a code fix.

## 6. Report

Group findings by severity:
- **High:** breaks the contract, parity, brief, AA contrast on narration/HUD values, or a WCAG tap-target fail.
- **Medium:** visible drift from Stitch, text collisions, or type that doesn't scale.
- **Low:** polish.

Each finding gives:
- chapter and viewport
- frame paths (reference and live)
- expected (the Stitch comp or a brief line) vs. actual
- the fix, with `file:line` where you can find it

Open with one line each on fidelity, responsiveness, and contrast/text visibility. The responsiveness and contrast lines must cover 1920, 768 and 390, even when nothing failed, so it's clear the checks ran. List false positives you ruled out in one line. End by asking which findings to fix.
