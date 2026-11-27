# Loop setup

Read by `/build` and `/autoloop` before they start. Fix only what's missing; on a project
that's already set up, every row is a no-op.

| If… | Then… |
|---|---|
| no git repo | `git init`, then commit what's there so undos have somewhere to go back to |
| `program.md`, `score.mjs`, `approve-checks.mjs` or `stats.sh` missing at the project root | copy it from `.claude/loop-kit/` (`cp`, don't rewrite it); `chmod +x stats.sh` |
| no `FEATURES.md` | copy `.claude/loop-kit/FEATURES.md` and replace the example with the feature(s) the human asked for |
| the feature asked for isn't in `FEATURES.md` | add a section for it: the rules only, in plain words, written from what the human said. Ask only about rules you genuinely can't infer |
| `checks/` or `drafts/` missing | create both |
| `.gitignore` doesn't list `results.tsv` and `.scores/` | add them, so undos never delete the log or the baselines |
| no test runner | install the usual one for the stack as a dev dependency: Vitest for JS/TS (`npm install -D vitest`), pytest for Python. Jest projects also need `jest-junit`. Other stacks: tell the human `score.mjs` needs a runner added to `runner()`, and stop |
| project-context says "not filled in", or disagrees with the code | fill it in from the real code, following the instructions inside it |
| `CLAUDE.md` doesn't mention the loop | append the block below |
| uncommitted changes you didn't make keep appearing | tell the human in one line that the loop's undos would wipe that work, and wait |

Block for `CLAUDE.md`:

```
## Feature loop
- Features are built by a Karpathy-style loop: `/build <feature>`, or `/autoloop <feature>`
  to also improve the loop as it goes. Loop rules: `program.md`. Specs: `FEATURES.md`.
  How the project fits together: the project-context skill.
- Never edit `checks/`, `score.mjs`, `approve-checks.mjs` or `.scores/`.
```

Check the scorer once checks are locked: `node score.mjs <feature>` should print a score
(a baseline of `0/?` with a crash is normal before the feature exists). If it says no test
runner, or every check file "couldn't run" for a config reason (e.g. the runner's config
only includes `src/`), tell the human: the runner config is locked to you, so they fix it.
