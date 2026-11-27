# bestSkills

A collection of agent skills and a few research packs. Skills are harness-agnostic: any agent that loads `SKILL.md` can use them.

## Where skills are

Each skill is a `SKILL.md` inside its pack. This repo also symlinks them into places harnesses already scan, from the git root:

- `.agents/skills/<name>` (Codex, OpenCode, and others)
- `.maki/skills/<name>` (Maki)

Packs that did not already live under `.claude/` or `.agents/` also have `<pack>/.agents/skills/`. Four names collide across packs and are linked with a suffix: `model-router-generic`, `model-router-codex`, `adversarial-loop-shopify`, `design-md-planner-al`.

Frontmatter is `name`, `description`, and optionally `license` and `metadata`. Do not add harness-specific keys.

## Wiki

`wiki/` is an LLM-maintained knowledge base for this repo. Read `wiki/SCHEMA.md` before changing it, and `wiki/index.md` before answering questions about the collection. Raw packs are sources. Do not copy a skill into the wiki.

## Boundaries

- Do not rewrite a pack's method while "cleaning it up." Portability edits change how a skill is invoked, not what it makes the agent do.
- `te/` and `source-code 2/` are upstream source dumps. Don't restructure them to match the skill convention.
- Symlinks under `.agents/` and `.maki/` point at the real skill directory. Edit the real file, not a copy.
