<!-- Copy into your project's CLAUDE.md (merge with what's there) and fill in the <…> parts. -->

We're building an immersive, scroll-based storytelling site about <subject>. We use Stitch for design.

Project on Stitch: <paste the link from `stitch url project <id>` once it exists>

## Stitch workflow

`brief.md` is the source of truth for the whole site: the chapter journey, narrative voice, visual direction, typography, accent color, and interaction model. Stitch is prompted only through Claude Code, never by hand.

- Before any Stitch prompt (generate, edit, variant, design system), read `brief.md` and build the prompt from it. Name the chapter or screen, its era or setting, beat, and signature moment, and carry over the visual direction (aesthetic, accent used sparingly, display typography, HUD typography, transitions).
- Every screen must fit the chapter flow and pacing in `brief.md`. Don't invent sections, CTAs, or styles the brief doesn't call for.
- If a Stitch output drifts from the brief, re-prompt to fix it rather than accepting it.
- If the brief is silent or ambiguous on something, ask before prompting. When a design decision gets settled, update `brief.md` so it stays current.

## Working loop

Run `/story-site` for the full sequence: `/brief` → Stitch (full journey, variants, connect, polish) → build → `/stitch-review` → `/story-review` → fix all → escalate.
