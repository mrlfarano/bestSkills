# code-review

- **Kind:** pack
- **Harness:** mixed
- **Skills:** first-time-user, fix-a-bug, rate-risk, review-loop, write-evals
- **Updated:** 2026-11-27

The review process from the Claude Code team, as skills: write an eval, rate its risk, loop build then independent verify and review, run a first-time-user pass, fix a bug against the eval. The loop's whole point is that checkers never see the builder's reasoning. That rule is unchanged. The mechanism is now "a fresh subagent" rather than an `Agent` call with `SendMessage` forbidden by name.

`first-time-user` keeps the visitor blind without a Claude-only agent flag. On Claude Code the agent file limits tools and a hook allowlists `agent-browser`. On any other harness the orchestrator puts only the brief in the prompt, and a visitor command outside that allowlist is a failed run, not a finding. Questions to the user are one message, not `AskUserQuestion`.

The eval gate (`node .claude/hooks/eval-gate.mjs`) is a real script. It runs from any harness that has Node. The Claude Code hook that blocks edits while an eval is unapproved does not. Run the script yourself before editing if you are not on Claude Code.

`CLAUDE.snippet.md` now says to paste into `AGENTS.md`, or into `CLAUDE.md` if that is the file the target repo uses.

Source: `code-review/code-review/skills/*/SKILL.md`, `code-review/code-review/CLAUDE.snippet.md`.
