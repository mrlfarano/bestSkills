# shopify-workflow

- **Kind:** pack
- **Harness:** mixed
- **Skills:** adversarial-loop, design-md-planner, orchestrator, prototype, review-ui, test-planner
- **Updated:** 2026-11-27

Stack-agnostic feature builder: plan checkpoints, write tests, prototype, then loop implement, behavior gate, UI gate, adversarial review. State lives in `docs/checkpoints/<slug>.json`. The orchestrator does not read source itself.

`orchestrator`, `test-planner`, `prototype`, and `adversarial-loop` read Project config from the project instruction file: `AGENTS.md` if the repo has one, otherwise `CLAUDE.md`. Parallel workers are several subagents in one message. `adversarial-loop` may resume the same fixer and critic, because the argument is a thread file. If the harness cannot resume by id, start a fresh agent and point it at that file.

The checkpoint hook (`.claude/hooks/checkpoint-gate.py`) only runs on Claude Code. The skill's "if the hook blocks you" rule still applies when you run the check yourself: don't skip a gate.

`CLAUDE.md` is a project-instruction template. A header at the top tells other harnesses to copy those sections into `AGENTS.md` or to point `AGENTS.md` at this file. The filename stays. The skills no longer require that exact filename. They require the **Project config** heading.

Name clashes: this pack's `adversarial-loop` is linked as `adversarial-loop-shopify`. Its `design-md-planner` keeps the plain name (the al-design-system twin is `design-md-planner-al`).

Source: `shopify-workflow/shopify-workflow/.claude/skills/*/SKILL.md`, `shopify-workflow/shopify-workflow/CLAUDE.md`.
