# graph-engineering

- **Kind:** pack
- **Harness:** portable
- **Skills:** spec-extract, verify-feature, feature-verify, second-opinion, a11y-audit, build-check, code-audit, design-check, full-review, perf-audit, review-router, security-audit
- **Updated:** 2026-11-27

Twelve review skills in three layers: standalone (`spec-extract`, `verify-feature`), embedded (`feature-verify`, `second-opinion`), and a chain of audits routed by `review-router`. The chain is the one to read first if you only open one file: `skills/3-chain/review-router/SKILL.md`.

`second-opinion`'s default is a fresh subagent that sees the packet and not the builder's reasoning. `scripts/second-opinion.sh` still calls `claude -p` and is the Claude Code option. The README and `VERIFICATION-SETUP-GUIDE.md` say the same thing. The script path inside this pack is `skills/2-embedded/second-opinion/scripts/second-opinion.sh`. A missing `claude` binary is not a failed review. The packet rule is unchanged: spec and code, never the builder's justification.

Source: `graph-engineering/graph-engineering/skills/**/SKILL.md`, `graph-engineering/graph-engineering/README.md`.
