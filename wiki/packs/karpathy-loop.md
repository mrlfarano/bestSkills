# karpathy-loop

- **Kind:** pack
- **Harness:** portable
- **Skills:** autoloop, build, project-context, write-checks
- **Updated:** 2026-11-27

Drop-in loop: agree on checks, freeze them, build one feature at a time in a fresh agent, and (with `autoloop`) rewrite the builder instructions from how the last run actually went. `$ARGUMENTS` and `disable-model-invocation` are gone. The user still has to say which feature; the skill asks if they didn't.

Lives under `.claude/skills/`, which Claude Code and any harness that scans that directory will find. Also linked from the repo root.

Source: `karpathy-loop/karpathy-loop/.claude/skills/*/SKILL.md`.
