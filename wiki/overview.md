# Overview

- **Kind:** concept
- **Harness:** mixed
- **Skills:** 75 SKILL.md files, 67 discoverable from the repo root
- **Updated:** 2026-11-27

bestSkills is a shelf of agent skills and a handful of research or source dumps. The useful unit is a pack: a top-level directory with one or more `SKILL.md` files, sometimes plus agents, hooks, and a project-instruction template.

Three ways to use it:

1. **Work in this repo.** Harnesses that scan `.agents/skills` or `.maki/skills` see the skills via symlinks. There is no root `.claude/skills`. Read `wiki/index.md` to pick one.
2. **Copy one pack** into a project. Packs with `<pack>/.agents/skills/` or an existing `.claude/skills/` are found on their own.
3. **Read the research packs** (`fable-vs-astra`, `fde`, `Loop-Engineering`, `prompts`). They are not skills. Don't ask an agent to "install" them.

The wiki compiles what the packs are and how they relate. It is not a second copy of the skills. When a pack changes, update its page, the index line, and `log.md`.

## Groups

**Execution discipline.** unlazy (gates on disk), be-ambitious (altitude/depth/range), wayfinder (decide, don't build), karpathy-loop (checks then build), headstart (research before building).

**Review and verification.** code-review, graph-engineering's audit chain, jev-use-cases, egm, second-opinion. Shared idea: the agent that wrote the code does not grade it.

**Build orchestration.** shopify-workflow, story-site-kit, deepseek-superagent, claude-video, claude-design-skills. They plan, delegate, and gate. Heavier than a single skill.

**Design.** al-design-system (shadcn, GSAP, slop detection), astra-video.

**Model and token policy.** model-router, tokens-savings, rtk, te (TokenEconomizer, a real Python plugin, not just a skill).

**Domain packs.** grok-bot-use-cases, agit-secret-guard, agent-distraction.

**Claude Code products without a portable skill.** vercel-ceo, claude-mods, mod-orchestrator. Left as-is.

**Not skills.** fable-vs-astra (model comparison and templates), fde (forward-deployed-engineer guide), Loop-Engineering, prompts, source-code 2 (Graft), claudemd (a CLAUDE.md template).
