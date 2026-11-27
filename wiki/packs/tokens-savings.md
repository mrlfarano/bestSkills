# tokens-savings

- **Kind:** pack
- **Harness:** portable
- **Skills:** model-router (Claude twin), advisor and model-router (Codex twin)
- **Updated:** 2026-11-27

Routing policy plus an advisor. `AGENTS.md` and `CLAUDE.md` both say: run model-router first; most prompts should be done inline; consult a stronger reviewer before a long approach and once before declaring done. Codex-only `spawn_agent` and `fork_turns` wording is gone. The advisor recommends a strong reviewer (the pack suggests gpt-5.6-sol at high effort) but tells the agent to use the strongest reviewer this harness can actually call.

See `wiki/packs/model-router.md` for which symlink is which.

Source: `tokens-savings/tokens-savings/AGENTS.md`, `CLAUDE.md`, `.claude/skills/`, `.codex/skills/`.
