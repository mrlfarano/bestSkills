# Wiki schema

This file is the schema layer of an LLM wiki for the bestSkills repo. The agent maintains the wiki. People curate sources and ask questions. Raw files under the repo root, outside `wiki/`, are sources: read them, never rewrite them to "match the wiki."

## Layers

1. **Sources.** The packs at the repo root (`unlazy/`, `code-review/`, …). Immutable from the wiki's point of view. A page may cite `path:line`. It may not restate a whole skill.
2. **Wiki.** `wiki/`. Markdown the agent owns: this schema, `index.md`, `log.md`, `overview.md`, and one page per pack or cross-cutting concept.
3. **Schema.** This file. If a convention here is wrong, change it in the same pass as the pages it affects, and append a `log.md` line.

## Page shape

Every page under `wiki/packs/` and `wiki/concepts/` starts with:

```markdown
# Title

- **Kind:** pack | concept | source-dump
- **Harness:** portable | claude-shaped | mixed
- **Skills:** comma-separated skill names, or "none"
- **Updated:** YYYY-MM-DD

One-paragraph summary. Then sections the page actually needs. Do not add empty sections.
```

Cite sources as repo-relative paths. Prefer a pointer over a copy. When two packs disagree, say so on both pages and on `wiki/concepts/contradictions.md`. Do not pick a silent winner.

## Operations

**Ingest.** A new or changed source: read it, update its pack page, update `index.md` one-liners, append `log.md`. One source may touch several pages (the pack page, a concept page, the index). Do not ingest by copying the source into the wiki.

**Query.** Read `index.md` first. Open only the pages that can answer. Cite the page and, if the claim is factual, the source path. A useful answer (a comparison, a decision) gets filed back as a concept page and an index line. Chat history is not the wiki.

**Lint.** Look for: a pack on disk with no page, a page whose skills list doesn't match the `SKILL.md` files, a contradiction nobody wrote down, an orphan page with no index line, a claim newer sources have superseded. Fix in the same pass. Append `log.md`.

## Conventions that are facts about this repo

- A skill is a directory containing `SKILL.md`. Portable frontmatter is `name`, `description`, and optionally `license` and `metadata`. Nothing else.
- Discovery does not depend on where the author put the file. Repo-level symlinks live in `.agents/skills/<name>` and `.maki/skills/<name>`. There is no root `.claude/skills/`. A harness that only scans `.claude/skills` sees a skill when that skill already sits inside a pack's `.claude/skills/`, or when that pack is the project you opened. Packs whose skills sit outside `.claude/` also have `<pack>/.agents/skills/<name>`.
- `.opencode/skills` is not linked. OpenCode sees this set only if it also reads `.agents/skills`. Copying one pack out of this repo still works for packs that grew a local `.agents/skills/`.
- Project instructions are `AGENTS.md` where a harness prefers it, `CLAUDE.md` where that file already exists. Skills say "the project instruction file (`AGENTS.md`, or `CLAUDE.md` if that is what this repo uses)."
- Subagents are "a fresh subagent," not a Claude Code `Agent` tool call. Jev's adversarial loop also starts fresh. Resuming an earlier agent is allowed only in shopify-workflow's adversarial loop, where the thread file is the memory. Review skills start fresh and do not receive the builder's reasoning.
- Hooks are an optional accelerator. A skill that needs a check to be correct also says how to run that check by hand.
- Name clashes get a suffixed symlink (`model-router-generic`, `model-router-codex`, `adversarial-loop-shopify`, `design-md-planner-al`). The skill's own `name:` field is unchanged.

## What does not belong in the wiki

Install transcripts, generated hook output, or a second copy of a skill body. TokenEconomizer (`te/`) and Graft (`source-code 2/`) are source dumps with their own docs; their pages stay short and point at those docs.
