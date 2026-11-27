# Apply this pack directly to a working environment

This is the setup procedure for an agent after the user asks to apply the pack. Make the relevant edits with your file-editing tool; there is no need to run `installer/install.py`. Merely reading, reviewing, or editing the pack is not an installation request.

## 1. Identify the destination and scope

Use the target project and tools named by the user or clearly established by the current task. The directory containing this resource pack is the source, not automatically the destination. If the destination is unclear, ask for it before writing elsewhere. Inspect the source files and available context while waiting.

Default to **project scope** when the user asks to improve the current project's workflow. Use **global scope** for requests about personal defaults across all projects. If both scopes are requested, keep shared personal preferences global and only project-specific additions local; do not repeat the same paragraphs in both places. If the user names both tools, configure both. Otherwise use the requested or established tool without adding a second tool's setup unasked.

## 2. Read the instructions already in effect

Inspect global files, project files, relevant nested instructions, imports, and the current configuration. Inspect content before deciding what to merge. Locate the actual active file rather than creating a parallel file that the tool will ignore.

| Tool and scope | Destination to inspect |
|---|---|
| Claude Code, project | `./CLAUDE.md`, `./.claude/CLAUDE.md`, any existing `./claude.md`, parent instructions, imports, and relevant `.claude/rules/` |
| Claude Code, personal | `~/.claude/CLAUDE.md`, or the equivalent under `CLAUDE_CONFIG_DIR` |
| Codex, project | The active `AGENTS.override.md` or `AGENTS.md` along the project-root-to-working-directory chain, plus configured fallback filenames |
| Codex, personal | `AGENTS.override.md` if active, otherwise `AGENTS.md`, under `CODEX_HOME` or `~/.codex` |

**Claude filename casing:** the documented filename is `CLAUDE.md`. If the project has `./claude.md`, inspect how it is loaded. On a case-insensitive filesystem, the lowercase and uppercase spellings can refer to the same file; preserve the existing file and never create a case-only duplicate. On a case-sensitive filesystem, do not assume lowercase discovery. If the lowercase file is the established source, merge there and ensure a recognized `CLAUDE.md` imports it with `@claude.md`, unless it is already imported through another recognized entry point. Preserve other imports and avoid circular or duplicate imports. If file identity or loading cannot be established, report that limitation rather than claim automatic activation.

**Codex overrides:** an `AGENTS.override.md` replaces the same-directory `AGENTS.md`; it is not an overlay. Merge into the active file. Do not create an override just to install this pack, and do not remove an existing override. Account for the configured combined instruction-size budget when adding content.

Discovery references: [Claude Code memory and imports](https://code.claude.com/docs/en/memory), [Codex AGENTS.md discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md). Check current documentation if the installed client's behavior differs.

## 3. Merge a small baseline

These ready-to-use sources contain no project placeholders. Despite the `global-` filenames, their working preferences can be merged into either project or global instructions:

| Target tool | Source |
|---|---|
| Claude Code / Fable | [global-CLAUDE.md](../fable/templates/global-CLAUDE.md) |
| Codex / Astra | [global-AGENTS.md](../astra/templates/global-AGENTS.md) |

Read the source and destination together. Add only missing, useful guidance. Merge by meaning, not just by matching exact strings. Preserve the user's existing wording when it already accomplishes the same purpose. Update an existing working-preferences section or add a concise section; do not replace the whole file with a template.

Keep commands, architecture decisions, conventions, and approval boundaries already present. Remove obsolete or conflicting guidance only when the user's setup request authorizes that correction and the evidence supports it. When two instructions express an unresolved user preference, preserve the boundary, complete independent setup, and report the conflict. Do not invent commands, product facts, path protections, or authorization.

An agent can infer project details from reliable repository evidence if requested, but these details are not required for this baseline. Do not copy `<placeholders>` from the fuller project templates into active files. Do not treat installed skills or templates as higher authority than the current task.

For projects using both tools, preserve an existing shared instruction structure. If `CLAUDE.md` already imports `AGENTS.md`, shared rules belong in the imported file and only Claude-specific additions belong in `CLAUDE.md`. Do not repeat those imported rules. Do not reorganize unrelated instruction files just to match this pack's example layout.

If a destination contains an installer-managed `fable-astra-pack` block, treat it as existing content. Do not append a second equivalent section. Direct edits inside that block are allowed when requested, but explain that the optional installer will subsequently require manual reconciliation instead of overwriting the edited block.

## 4. Install reusable skills in the chosen scope

A general request to apply this pack includes the relevant instruction-audit skill. These skills propose changes; they do not apply their findings automatically. If an equivalent skill is already installed, reuse it instead of creating a second copy. If the user requested only instruction-file edits, limit the setup to those files.

| Skill source | Project destination | Global destination |
|---|---|---|
| [Fable audit](../fable/templates/.claude/skills/prompt-audit/SKILL.md) | `.claude/skills/fable-pack-audit/SKILL.md` | `~/.claude/skills/fable-pack-audit/SKILL.md` |
| [Astra audit](../astra/templates/.agents/skills/instruction-audit/SKILL.md) | `.agents/skills/astra-pack-audit/SKILL.md` | `~/.agents/skills/astra-pack-audit/SKILL.md` |

Use `CLAUDE_CONFIG_DIR` for Claude's global destination if configured. Codex user skills remain under `~/.agents/skills`. When copying the Fable audit, change its frontmatter name from `prompt-audit` to `fable-pack-audit`; change Astra's from `instruction-audit` to `astra-pack-audit`. Keep the description and body intact unless adapting an actual environment-specific mismatch. Preserve differing existing skill content and merge deliberately; do not overwrite it blindly.

After reload, invoke `/fable-pack-audit` in Claude Code or `$astra-pack-audit` in Codex when needed. A setup request alone does not require a full audit of every unrelated skill on the machine.

## 5. Apply optional components only when relevant

| Need | Source and action |
|---|---|
| More progress updates or readable summaries in Claude | Merge selected wording from the [output style](../fable/templates/.claude/output-styles/readable.md), or install and activate that style if the user wants it. Avoid duplicating the same wording in CLAUDE.md |
| Claude delegation with explicit models | Adapt the [agent definitions](../fable/templates/.claude/agents/) when delegation is requested; check model availability and the user's usage preferences |
| Codex effort, profiles, or subagent defaults | Merge relevant [config entries](../astra/templates/.codex/) into the active config layers; check precedence and preserve unrelated values |
| Protected project files | Configure the [protected-path hook](../fable/templates/.claude/hooks/protect-paths.sh), list, and settings together using actual user/project boundaries; an empty list protects nothing |
| Unattended work | Adapt the [Claude](../fable/templates/CLAUDE.unattended.md) or [Codex](../astra/templates/AGENTS.unattended.md) template to the authorized task and its real checks; preserve other approval requirements |
| Chat application instructions | Merge [Claude text](../fable/chat-instructions.txt) or [ChatGPT text](../astra/chat-instructions.txt) into the requested account/project settings if app access is available and authorized; otherwise return paste-ready text |

A general baseline setup does not imply switching models, increasing effort, changing permissions, enabling paid usage, scheduling work, or installing every optional component. Use the user's stated workflow to select these additions.

## 6. Verify and report the actual result

Check that each destination exists, preserves existing project content, and has no unresolved placeholders, duplicate preferences, broken imports, or new instruction conflicts. Check skill frontmatter and directory names. If settings were edited, validate syntax and use the relevant client checks available without starting paid work. For a documentation-only merge, a targeted diff and discovery check are enough.

Use session diagnostics or the client's instruction listing to confirm loading where possible. Otherwise tell the user to start a new session and name exactly which paths should load. Do not claim a newly written file is already active in an existing session without evidence.

Report the scope, changed paths, important behavioral changes, checks performed, and any unresolved conflict or reload step. Do not claim measured workflow improvement without running representative tasks. On a repeated setup request, inspect the existing result and make only necessary changes.
