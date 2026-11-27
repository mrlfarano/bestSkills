# Log

Append-only. Each entry starts with `## [YYYY-MM-DD] kind | title` so `grep "^## \[" wiki/log.md` lists them.

## [2026-11-27] lint | wiki caught up to the fixes

Pack pages for code-review, shopify-workflow, graph-engineering, egm, and deepseek-superagent now match the skills after the review fixes. Portability page no longer describes the clumsy `$ARGUMENTS` gloss. Contradictions item 1 matches the shopify lookup rule. Index no longer says Loop-Engineering is unpaged. Schema was already right.

## [2026-11-27] fix | review leftovers

- `first-time-user` no longer claims a non-Claude harness will skip instructions because an agent file says so. The orchestrator enforces the blind brief. Without the hook, a visitor command outside the allowlist is a failed run.
- Shopify skills look up Project config in the project instruction file, not only `CLAUDE.md`. Parallel work is "several subagents in one message," not `Agent` calls.
- `be-ambitious` and `egm` review no longer name the Agent tool. Egm still prefers `egm-lite:<name>` when that plugin agent exists.
- `second-opinion` README and the setup guide match the skill: subagent by default, script path is `skills/2-embedded/second-opinion/scripts/second-opinion.sh`.
- Overview no longer says a root `.claude/skills` walk sees the symlinks.
- Deepseek agent files stay Claude-shaped. The pack page says to paste them into a fresh subagent. Not rewritten, because they are agent definitions, not the skill.

## [2026-11-27] lint | GLM-5.4 and SOL 6.1 review

GLM-5.4 at max effort (fail) and SOL 6.1 at high effort (usable, with gaps) both read the tree. They agreed on the defects and disagreed on the verdict. Filed here rather than left in the chat.

Agreed and fixed:

- `second-opinion.sh` still calls `claude -p`. The skill now treats a fresh subagent as the default and the script as a Claude Code option. The graph-engineering page no longer says the call was removed.
- `wiki/SCHEMA.md` claimed a root `.claude/skills` walk sees every skill. It does not. There is no root `.claude/skills`. The schema and the portability page now say so.
- `egm` review pointed agent briefs at `skills/agents/`. They live at `egm/agents/`, two directories up. The path works through the symlink too.
- `$ARGUMENTS` had been replaced by a sentence fragment dropped into the middle of lines (`Build the text the user supplied…`). Those lines now say "the target" or name the actual input.
- `AskUserQuestion` in skill bodies is now "ask in one message." TokenEconomizer's tool catalog still names the Claude tool, because that file is a source dump describing Claude Code.
- Contradictions page now says which adversarial loop to run, and that jev's loop does not resume.

Left alone, both reviewers: vercel-ceo, claude-mods, mod-orchestrator, te/, source-code 2, skill `name:` fields, hook files.

SOL's line, kept: mentioning Claude Code is not a failed port. A harness that only reads `SKILL.md` has to be able to follow the body. A remaining `CLAUDE.md` is a file the skill may open.

## [2026-11-27] ingest | repo-wide portability pass and first wiki

Read every top-level pack. Rewrote skill frontmatter and Claude-only call sites (`$ARGUMENTS`, `claude -p`, `SendMessage`, `subagent_type`, `CLAUDE_PLUGIN_ROOT`) into harness-neutral wording. Left hook files in place and documented the manual fallback where a skill depended on one. Symlinked 63 skills plus 4 clash aliases into `.agents/skills/` and `.maki/skills/`, and added per-pack `.agents/skills/` for packs that were not already under a discovery directory. Wrote this schema, `index.md`, `overview.md`, `concepts/portability.md`, and one page per pack.
