# deepseek-superagent

- **Kind:** pack
- **Harness:** portable
- **Skills:** write-tickets
- **Updated:** 2026-11-27

A router session that does not build, plus a skill that writes tickets for other agents. The skill body is portable. The router and worker agent files under `.claude/agents/` still speak Claude Code (`subagent_type`, the Agent tool). On another harness, paste those files into a fresh subagent prompt instead of relying on the type name. The snippet users paste into project instructions names `AGENTS.md` as well as `CLAUDE.md`. The README still says the pack needs Claude Code; that is the install path for the agent files, not a requirement of `write-tickets` itself.

Source: `deepseek-superagent/deepseek-superagent/.claude/skills/write-tickets/SKILL.md`.
