# Contradictions

- **Kind:** concept
- **Harness:** mixed
- **Skills:** none
- **Updated:** 2026-11-27

Things two packs assert that are both reasonable and not the same. Not resolved. Query answers should name which one they are using.

1. **Where project instructions live.** `fable-vs-astra` wants shared facts in `AGENTS.md` and model tuning in the model-specific file. `shopify-workflow` still ships a `CLAUDE.md` template. Its skills now look up the **Project config** heading in `AGENTS.md` if the repo has one, otherwise in `CLAUDE.md`. The headings were not merged into a new file. The template header still says to copy or point.

2. **Who keeps the plain skill name.** When two skills share a `name:`, the symlink farm can only expose one under that name. Winners: tokens-savings Claude `model-router`, jev `adversarial-loop`, shopify `design-md-planner`. The others have suffixes. This is a discovery constraint, not a judgment that the winner is better.

3. **Resume vs fresh.** Review skills (code-review, second-opinion, sweep) forbid resuming the builder. Jev's `adversarial-loop` also starts fresh every round. `shopify-workflow`'s adversarial loop may resume the same fixer and critic, because the argument is the point and the thread file is the memory. If the harness cannot resume by id, that skill starts a fresh agent and points it at the thread. Both are intentional.

Which adversarial loop to run: plain `adversarial-loop` (jev) for a risk-triaged review of a diff. `adversarial-loop-shopify` only inside a shopify checkpoint that already has Project config, gate markers, and `docs/LEARNINGS.md`.

4. **Hooks as enforcement.** `unlazy` and code-review treat a hook as optional hardening and put the real check in a script. `shopify-workflow`'s checkpoint gate is load-bearing on Claude Code (it blocks out-of-order edits). On other harnesses that block does not exist; the agent has to refuse the shortcut itself. That is a weaker guarantee, and the pack page says so.
