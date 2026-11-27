# te

- **Kind:** source-dump
- **Harness:** mixed
- **Skills:** config, microskills, repos, status, toolprune (inside the plugin, not in the repo farm)
- **Updated:** 2026-11-27

TokenEconomizer: a Python plugin for Claude Code, Codex, Copilot CLI, and Pi. It learns from finished sessions (micro-skills, tool pruning, loop guard). The Codex skills under `plugin/codex-skills/` are installed by that plugin's own layout. They were not symlinked into `.agents/skills`, because copying them out would split them from the package they call.

`CLAUDE.md` at the package root is developer documentation for the plugin, accurate, and left as-is.

Source: `te/te/TokenEconomizer/README.md`, `CLAUDE.md`, `plugin/codex-skills/*/SKILL.md`.
