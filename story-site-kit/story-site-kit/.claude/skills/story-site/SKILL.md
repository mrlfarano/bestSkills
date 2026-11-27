---
name: story-site
description: >-
  End-to-end workflow for an Awwwards-calibre, scroll-driven storytelling site
  on any subject: interview → brief.md → Stitch full-journey screen + variants
  → connect and polish the design → build in the repo → stitch-review →
  story-review → fix everything → escalate. Routes to the brief, stitch,
  scrollytelling, stitch-review and story-review skills and carries the lessons
  learned from previous builds. Use when the user wants to make a story site
  or landing page that "tells a whole story", asks what the next step is, or
  says "make it more insane", "too simple", or "fix all".
---

# Story site: the whole loop

Each phase ends with a user checkpoint. `brief.md` is the source of truth throughout: read it before every Stitch prompt and every build change, and add a dated Decisions entry whenever something is settled.

| Phase | Do | Skill |
|---|---|---|
| 1. Brief | Interview in AskUserQuestion rounds → `brief.md` | `brief` |
| 2. Design | Full-journey Stitch screen → review → variants → **connect** each → **polish** the master | `stitch` → [flows/story-site.md](../stitch/flows/story-site.md) |
| 3. Build | Implement the master screen in the repo | `scrollytelling` → [references/story-site-patterns.md](../scrollytelling/references/story-site-patterns.md) |
| 4. Fidelity QA | Built page vs. Stitch at 1920/1280/768/390, plus contrast | `stitch-review` |
| 5. Story QA | Hostile-juror critique of arc, climax, frame device, motion | `story-review` |
| 6. Escalate | "More insane" passes, then repeat 4–5 | [escalation ladder](#escalation-ladder) |

## Working rules (each one came from a correction on a previous build)

- **Interview, don't guess.** Ask design questions with AskUserQuestion. If a question times out, take the recommended option, say so, and log it as "defaulted". Re-ask later if it matters.
- **Read the framework's bundled docs first.** For Next.js, read `node_modules/next/dist/docs/` before writing code (APIs change: `preload` replaced `priority`, `images.qualities` is required, `LayoutProps`, `cacheComponents`).
- **Verify before you report.** Screenshot the real page with headless Chrome at desktop and phone sizes *and* with `prefers-reduced-motion`, scrolling through every chapter and every cut. Reports say what was verified and what wasn't.
- **"Fix all" means all.** Fix every finding, including Lows, then re-run the capture and contrast check. If something truly can't be done (a missing asset, a blocked download), say exactly why and what unblocks it.
- **Tone down ≠ remove.** "Lessen this effect" means keep it, but subtler: lower opacity, shorter, fewer. Reserve full removal for reduced motion.
- **Contrast is part of every pass,** not a follow-up. Text over photos gets a scrim, accent words get a dark halo, and HUD and caption text are never dimmer than neutral-300/400 on a dark backing.
- **Asset honesty.** AI-generated stand-ins are fine if the user accepts them, but label them on `/credits`. Never present them as archival.
- **No scope creep without the brief.** Effects added during escalation go into the brief's Decisions; effects the review says compete (for example slate cards on top of film burns) come out.
- **Don't commit or publish** unless asked.

## Escalation ladder

When the user says "too simple" or "make it more insane", climb in this order. Each rung must serve a beat; record it in the brief.

1. **Match-cut motif:** one fixed element (a ring, frame, or line) that locks onto a feature in every chapter's image and glides between them during cuts.
2. **Direction changes:** one chapter runs sideways (a pinned horizontal track with parallax depths), entered by a *corner turn* (it slides in from the right while the previous chapter scrolls up). Use it for a chapter that means "going out", not for every chapter.
3. **Set pieces with physical cues:**
   - **Launch moment** when the preloader completes: one shake and one flash.
   - **Arrival** for the climax: a zoom scrubbed with a countdown, a texture thickening near the end, a judder in the final stretch, one flash at contact, then stillness before the line lands.
   - **Turn and pull-back** to end on: a whip-pan to the subject, then a powers-of-ten zoom-out.
4. **Velocity feedback:** a subtle warp/streak field and a skew on the sideways track, driven by scroll speed. Keep both faint.
5. **Living HUD:** values decode or scramble on chapter change; a second line follows the frame device's own value.
6. **Smooth scroll:** Lenis, driven from the same frame loop.

Then run `story-review`. Spectacle that outshines the climax, or that piles several effects onto one cut, is a finding.

## Typical sequence for a session

1. `/brief` → confirm the arc.
2. Generate the full-journey screen. Fix any drift by re-prompting (don't accept drift). Generate 3 variants. Connect every screen to the section contract, picking one as master. Polish the master (HUD start state, motif, imagery). Record the screen IDs in the brief.
3. Build. Keep a single client component for all scroll logic, with pure-markup chapters.
4. `/stitch-review` → fix all → `/story-review` → fix all.
5. Ask whether to sync the final direction back into Stitch.
