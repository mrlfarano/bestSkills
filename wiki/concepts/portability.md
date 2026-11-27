# Portability

- **Kind:** concept
- **Harness:** portable
- **Skills:** all of them
- **Updated:** 2026-11-27

A skill here is portable when any harness that reads `SKILL.md` can follow it without a Claude Code feature. The contract is in `wiki/SCHEMA.md`. This page records what was coupled, what we changed, and what is still honestly single-harness.

## What "portable" means here

Required: `name` and `description`. Optional: `license`, `metadata`. The body speaks in operations (search, read, spawn a fresh subagent, run this script) rather than product tool names. A skill takes its scope from what the user named, and asks once if that is missing. It does not use `$ARGUMENTS` or `AskUserQuestion`. Project instructions are "the project instruction file (`AGENTS.md`, or `CLAUDE.md` if that is what this repo uses)."

## What we did not pretend

- **Hooks** under `.claude/hooks/` still run only on Claude Code. Skills that need the check (`unlazy` stop hook, code-review eval gate, shopify checkpoint gate, vercel first-timer bash hook) now say how to run the same check by hand. The hook files stay, because deleting them would make Claude Code worse.
- **Slash commands** in `.claude/commands/` and `wayfinder/commands/` are Claude Code commands. The skill body is the portable interface. Typing `/name` does nothing on a harness that has no such command.
- **Agent definition files** (`.claude/agents/*.md`) are briefs. Portable skills say: paste that file at the top of a fresh subagent prompt. They no longer require `subagent_type`. Deepseek's router and worker files still contain `subagent_type`. Those are agent definitions, not skills. Paste them. Do not expect the type name to resolve.
- **`te/` Codex skills** stay inside TokenEconomizer's plugin tree. They are installed by that project, not by this repo's symlink farm.
- **Templates** in `fable-vs-astra/.../templates/` are examples of per-model instruction files. They are not live skills.

## Discovery

Maki, Claude Code, Codex, and OpenCode look in different directories. Symlinks at the repo root cover `.agents/skills` and `.maki/skills` only. There is no root `.claude/skills`, so Claude Code opened at this repo's root will not see these skills unless it also scans `.agents` or `.maki`, or you open a pack that already has its own `.claude/skills`. `.opencode/skills` is not linked. Add that symlink if OpenCode does not also read `.agents/skills`.

Copying a single pack out of the monorepo: packs with a local `.agents/skills/` keep working. Packs that already used `.claude/skills/` (karpathy-loop, shopify-workflow, story-site-kit, agent-distraction, grok-bot-use-cases) keep working on Claude Code and on any harness that scans `.claude/skills`.

## Name clashes

| Link | Real file | Why |
|---|---|---|
| `model-router` | `tokens-savings/.../.claude/skills/model-router` | first one kept the plain name |
| `model-router-generic` | `model-router/model-router` | tier table, no product |
| `model-router-codex` | `tokens-savings/.../.codex/skills/model-router` | Codex-flavored twin |
| `adversarial-loop` | `jev-use-cases/.../adversarial-loop` | first one kept the plain name |
| `adversarial-loop-shopify` | `shopify-workflow/.../adversarial-loop` | same idea, shopify pack's version |
| `design-md-planner` | `shopify-workflow/.../design-md-planner` | first one kept the plain name |
| `design-md-planner-al` | `al-design-system/.../design-md-planner` | design-system twin |

The `name:` inside each `SKILL.md` was not renamed, so a pack installed on its own still has the original name. Only the monorepo link is suffixed.

## Still Claude-shaped on purpose

`vercel-ceo/` and `claude-mods/` are Claude Code products: commands, agents, and hooks, and no `SKILL.md`. Their READMEs still say to copy `.claude/` into a project. Making them portable would mean inventing a skill those packs don't have. `mod-orchestrator/` is the same kind of plugin. See their pack pages.
