---
name: brief
description: >-
  Interview the user in rounds with AskUserQuestion until the idea for a
  scroll-driven storytelling site is fully specified, then write `brief.md`,
  the single source of truth that the Stitch, build, and review skills read.
  Subject-agnostic (history, product launch, biography, science, brand
  story…). Use when the user wants to start a new story site, says "interview
  me", "write the brief", "/brief", or asks to update or re-run the brief.
---

# Brief: interview → `brief.md`

Run an interview until every field of the brief template is decided, then write `brief.md` at the repo root. Every later step (`stitch`, `scrollytelling`, `stitch-review`, `story-review`) treats this file as the rubric, so a vague brief causes vague design. Read [references/brief-template.md](references/brief-template.md) before the first question.

## How to interview

- **Use AskUserQuestion only, ask up to 4 questions per round, and give each 2–4 concrete options.** Write the options for *their* subject. Put your recommended option first and mark it "(Recommended)". Use `multiSelect` for "pick all that apply" (tones, must-have beats, hooks).
- **Run rounds until the template is full, usually 6–8.** Don't write the brief after round 1. Each round builds on the previous answers: options in round 4 should already reflect the story chosen in round 1.
- **Hunt for contradictions and ask about them directly.** For example, the chosen ending happens chronologically before the last chapter. Offer two or three ways to reconcile it; a frame device is often the answer.
- **Close with a concrete proposal.** Before writing, present the full chapter list (number, title, era or setting, beat) as one question: "Lock it / change X / add Y".
- **If a question times out** (the user is away), take the recommended option, say so in your reply, and log it under **Decisions** as "defaulted". You can re-ask later.
- **If something is left unanswered,** write your proposal into the brief and list it under **Open questions**. Never leave a field blank.

## Rounds (adapt the wording to the subject)

1. **Core:** what story (offer 4 framings: origin → now, journey outward, one subject's biography, the history of a movement); purpose (pure experience, brand or product, educational, event); emotional tone (multi-select); narrator (the viewer as "you", a character, an omniscient documentary voice, or no narration).
2. **Shape:** span and scope; structure (5–7 chapters, one continuous journey, a countdown frame, or a hub to explore); must-have beats (multi-select); total length (3–5, 5–10, or 10+ minutes).
3. **Look and feel:** medium (real-time 3D, archival or real photos, a hybrid, or illustration); aesthetic; interaction model (scroll-driven, scroll plus set pieces, or click/hold to advance); sound (full soundscape, ambient only, or none).
4. **Hooks:** the opening's first five seconds (a preloader that is part of the story, a single question, a hero image, or a countdown); the ending; how narration is delivered (big kinetic type, subtitles, data plus a quote, or a mix); persistent hooks (multi-select: a live readout/HUD that ticks with scroll, progress drawn as a path, cliffhanger chapter ends, easter eggs).
5. **Reconcile and style:** resolve any contradiction from earlier rounds; typography direction; accent color; chapter transitions (film cuts/burns, fades, zoom/scale, pinned stacks).
6. **Audience and platform:** primary audience; mobile approach (full parity is the default); working title; anything after the ending (usually nothing).
7. **Lock:** confirm the chapter list; choose the climax's signature moment; media treatment (multi-select); accessibility stance.

### Ask about these even though users rarely raise them

Each of these came up late, and expensively, on a previous build. Decide them in the interview instead:
- **The climax:** which chapter is the single biggest moment. Nothing else on the page may match it in scale or spectacle.
- **The frame device:** a setup in an early chapter that is kept alive through the middle and pays off at the end. The payoff must not be given away early.
- **Accent budget:** which chapter is the accent color's peak. The rest of the page uses at most one accent per chapter.
- **Persistent readout (HUD):** what it measures, and confirmation that its values only ever move forward. If the story jumps back in time, the readout needs a non-numeric value at that point (for example "STILL FLYING") rather than a date that goes backwards.
- **Pull lines:** every chapter ends on a short line that pulls into the next one.
- **Direction:** all vertical, or some chapters sideways (horizontal pans or "corner turns"). Note which chapters and why. Sideways should mean something, such as travelling outward.
- **The ending:** what is on screen in the final frame (usually only the closing image). Where credits live (a `/credits` route linked from the HUD, not in the ending).
- **Assets:** real/archival only, or AI-generated stand-ins acceptable. Stand-ins get labelled on the credits page.
- **Libraries:** whether open-source animation and scroll libraries (Lenis, GSAP…) are allowed.
- **Reduced motion:** the fallback (crossfades, stacked sideways chapters, no flashes) and whether mobile keeps the signature moments.

## Write the brief

Fill [references/brief-template.md](references/brief-template.md) completely and save it as `brief.md`. Keep the user's words for titles and lines. Then:
- Add a **Decisions** entry for every choice, dated (absolute date), with "defaulted" where a question timed out.
- If the project's `CLAUDE.md` has no Stitch workflow rules yet, offer to add the snippet from the kit's `CLAUDE.template.md`.
- End by summarizing the arc in three lines and naming the next step: generating the full-journey Stitch screen (see the `story-site` skill).

## Updating an existing brief

When a design decision is settled later (in a Stitch round, a review, or a "fix all" pass), update the matching section *and* add a dated Decisions entry. A brief that has drifted from the build is a bug: the review skills grade against it.
