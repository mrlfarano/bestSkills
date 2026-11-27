# Story Site Kit

A set of Claude Code skills for building an Awwwards-calibre, scroll-driven storytelling website on **any subject**: a company history, a product launch, a biography, a science explainer, a city, a sport. You get interviewed, a design is generated in Google Stitch, it is built in your repo, then it is reviewed twice (against the design, then as a story) and fixed.

The skills carry the lessons from a full build: what reviewers flagged, what had to be redone, and what made it feel "insane" without breaking accessibility.

## What's inside

| Skill | Use it for |
|---|---|
| `story-site` | **Start here.** The whole loop, the working rules, and the "make it more insane" escalation ladder. |
| `brief` | Interview rounds, one message at a time, → `brief.md`, the source of truth. Includes a fill-in template. |
| `stitch` | The Stitch CLI skill, plus `flows/story-site.md`: prompt templates for the full-journey screen, variants, "connect" (section contract), polish, and CLI gotchas. |
| `scrollytelling` | Scroll-storytelling guidance, plus `references/story-site-patterns.md`: the proven build architecture and patterns (sticky stages, one rAF loop, match-cut ring, corner turns, sideways tracks, set pieces, HUD, Lenis, contrast scrims, reduced-motion matrix, verification). |
| `stitch-review` | Built page vs. Stitch at 1920/1280/768/390, plus measured WCAG contrast. Ships `shoot.mjs` (no npm deps). |
| `story-review` | Hostile-juror critique of the arc, climax, frame device, pacing, accent budget, ending, and motion. |

Also included: `CLAUDE.template.md`, the project rules to paste into your `CLAUDE.md`.

## Requirements

- Claude Code
- Node 20+ and a web app to build in. The patterns are written for Next.js (App Router) + Tailwind v4; the mechanics are plain DOM/CSS and port to other stacks.
- Google Chrome installed locally (the review scripts drive it headless)
- The Google Stitch CLI, signed in: `stitch login`, then check with `stitch status --json`
- Optional: `ffmpeg` (tiling screenshots for review) and `npm i lenis` (smooth scroll)

## Install

1. Copy `.claude/skills/*` from this kit into your project's `.claude/skills/` folder (or `~/.claude/skills/` to use them everywhere).
2. Merge `story-site-kit/CLAUDE.template.md` into your project's `CLAUDE.md` and fill in the subject.
3. Restart Claude Code (or start a new session) so the skills load.

## Use

```
/story-site        # walks the whole loop
/brief             # just the interview → brief.md
/stitch            # Stitch work (it routes to the story-site flow when brief.md exists)
/stitch-review     # QA against the design + responsiveness + contrast
/story-review      # story & motion critique
```

Typical session: `/brief` → generate the full-journey screen and 3 variants → connect them → polish the master → build → `/stitch-review` → "fix all" → `/story-review` → "fix all" → "make it more insane" → review again.

## Notes

- **Subject-agnostic:** nothing in the skills assumes a topic. Examples refer to roles (the climax chapter, the frame device, the accent's peak chapter, the HUD), not to any particular story.
- **Stitch generates its own imagery.** Swap in real assets during the build. If you keep generated stand-ins, the kit labels them on a `/credits` page.
- **The `stitch` skill is the Stitch CLI's own skill** (installed by `stitch agent-skills add`), with additions: `flows/story-site.md`, one routing line, and two operational rules in `SKILL.md`. If you reinstall it from the CLI, re-add those.
- **Scratch output** goes in `.stitch/` (add it to `.gitignore`).
