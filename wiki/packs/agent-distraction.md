# agent-distraction

- **Kind:** pack
- **Harness:** portable
- **Skills:** sweep
- **Updated:** 2026-11-27

Finds outdated guidance (TODOs, plans, project instructions, rules, memory) and will not edit any of it until a fresh subagent has marked it outdated and the user has approved. Two copies of the skill exist; `agent-distraction/agent-distraction/` is a nested duplicate and is not symlinked. The live one is `.claude/skills/sweep`.

The archive guard hook (`.claude/hooks/guard-archive.mjs`) is Claude Code only. The skill already says not to read `archive/` and to search with the repo's ignore rules, which is the manual equivalent.

Source: `agent-distraction/README.md`, `agent-distraction/.claude/skills/sweep/SKILL.md`.
