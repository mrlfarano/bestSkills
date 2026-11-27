# model-router

- **Kind:** concept
- **Harness:** portable
- **Skills:** model-router (three variants)
- **Updated:** 2026-11-27

Three skills, one idea: don't use the frontier model for a rename, and don't use a cheap model for a concurrency bug.

| Symlink | File | What it assumes |
|---|---|---|
| `model-router` | `tokens-savings/tokens-savings/.claude/skills/model-router/SKILL.md` | won the plain name; Claude-shaped twin, now speaking in "fresh subagent" |
| `model-router-generic` | `model-router/model-router/SKILL.md` | tiers: cheap, standard, frontier, last-resort. Map them onto whatever this harness has. Examples from the Claude family stay as examples. |
| `model-router-codex` | `tokens-savings/tokens-savings/.codex/skills/model-router/SKILL.md` | was `spawn_agent` / `fork_turns`. Now "this harness's subagent tool, with a model override when the harness allows one." |

Prefer `model-router-generic` when the harness is not Claude Code or Codex. The tokens-savings twins match that pack's advisor flow.

Bail-out rule, shared: if the task is small, conversational, or depends on context the subagent doesn't have, do it inline.
