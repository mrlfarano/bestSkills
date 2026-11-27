# Claude Fable 5.1 in Claude Code (subscription)

Setup and configuration for Claude Code signed in with a Pro, Max, Team, or Enterprise plan. Settings keys, frontmatter fields, and commands come from code.claude.com docs as of 2026-09-11.

## 1. Version and selecting Fable

```bash
claude update          # Fable 5.1 needs 2.1.257+; update to 2.1.260+ for the caching fix
claude --model fable   # start a session on Fable 5.1
```

Inside a session:
- `/model fable` switches models. Press `Enter` to switch *and save as your default*, or `s` for this session only.
- `/model claude-fable-5` selects the previous Fable model.
- If the picker doesn't list Fable, typing `/model fable` still checks availability with the server.

**Useful aliases:** `fable` (Fable 5.1), `best` (Fable where you have access, otherwise Opus), `opus` (Opus 5), `sonnet` (Sonnet 5), `haiku`, `opusplan` (Opus in plan mode, Sonnet for execution). There's no Fable version of `opusplan`.

**Default model by plan:** Max, Team Premium, and Enterprise default to Opus 5. Pro and Team Standard default to Sonnet 5. No plan defaults to Fable. Once you pick Fable with `/model`, it's saved, and later sessions start on it.

**Where the model setting comes from, highest priority first:** `/model` in session → `claude --model` → `ANTHROPIC_MODEL` → `"model"` in settings → `ANTHROPIC_DEFAULT_MODEL`.

### Billing on Pro and standard seats

Fable isn't included in these plans' limits, so Fable requests bill **usage credits** at API rates.
- In an interactive session, Claude Code **asks for consent** before billing credits, and the `/model` picker shows "Requires usage credits".
- **`claude -p` (non-interactive) and the Agent SDK bill credits without asking.** Don't script Fable on Pro unless you mean to spend credits.
- In background, Remote Control, and agent-team sessions, the consent prompt waits up to 5 minutes (`dialogExpiry`). If nobody answers, the turn ends.
- Turn on and cap credits in claude.ai under Settings → Usage, or run `/usage-credits`.

### Max and premium seats

Up to 50% of your weekly limit can go to Fable. After that, Fable uses usage credits, or you can switch models. The general limit messages ("session limit" and "weekly limit") are shared across all models, so switching models doesn't get you past them.

## 2. Effort

| Method | Example |
|---|---|
| Interactive slider | `/effort`, or the left and right arrow keys in `/model` |
| Set directly | `/effort medium`; `/effort auto` clears the saved level |
| One session | `claude --effort xhigh` |
| Environment | `CLAUDE_CODE_EFFORT_LEVEL=medium` (this is the only way to make `max` persist) |
| Settings | `"effortLevel": "high"`, or per model: `"modelSettings": {"claude-fable-5-1": {"effortLevel": "medium"}}` (`max` isn't accepted in settings) |
| Cap | `"maxEffortLevel": "high"` (v2.1.267+) |
| Per subagent or skill | `effort:` in frontmatter |
| One turn | Include `ultrathink` in your prompt |

- **Default in Claude Code: `high`.**
- **For subscription users, `medium` is often the better daily setting on Fable.** Anthropic says it roughly matches Fable 5 at lower cost. Raise it for hard problems. Unlike Fable 5, Fable 5.1 doesn't keep a sticky effort level across sessions.
- **Changing effort mid-session on Fable 5.1 keeps the prompt cache** (2.1.260 and later). **Switching models doesn't.** Every model switch, `opusplan` toggle, and classifier fallback starts a cold cache and re-reads the whole conversation.
- **Thinking can't be turned off on Fable.** The thinking toggle, `alwaysThinkingEnabled`, and `MAX_THINKING_TOKENS=0` do nothing. Set `showThinkingSummaries: true` to see summaries with `Ctrl+O`.

Anthropic's guidance on choosing: *"for most tasks you should use the model's default effort level"*. Raise it if Claude skipped files or tests. Move up a model if it had all the context and still got it wrong.

## 3. Making your allowance last

Official tips, most useful first:

1. **`/clear` between unrelated tasks.** Stale context is resent on every message. `/rename` a session first so you can `/resume` it later.
2. **Check `/usage`.** On subscription plans it flags anything taking 10% or more of recent usage, such as long context or cache misses, with a tip.
3. **Use `/compact <focus>`** to control what survives summarization, or add a `# Compact instructions` section to CLAUDE.md. Compacting a large context is itself a large request. `/clear` costs nothing.
4. **Pick the model per task.** Sonnet handles most coding. Save Fable for the hard parts. Keep in mind that each switch costs a cache rebuild, so switch at task boundaries, not mid-task.
5. **Set cheaper models on subagents** (see §6). Otherwise a Fable session spawns Fable subagents.
6. **Keep CLAUDE.md under 200 lines.** Move specialized procedures into skills, which load only when invoked.
7. **Prefer CLI tools to MCP servers** where possible, and turn off unused servers with `/mcp`.
8. **Use hooks to trim noisy output**, for example grepping a 10,000-line log for `ERROR` before Claude reads it.
9. **Use `/btw` for side questions.** The answer never enters the conversation history.
10. **Use plan mode (`Shift+Tab`) for complex changes**, and `Esc` or `/rewind` to course-correct early. Skip the plan if you could describe the diff in one sentence.
11. **Avoid long idle gaps in big sessions.** The cache lasts 1 hour on a subscription but only 5 minutes once you're on usage credits. After a break, Claude Code offers to resume from a summary.

Also:
- Agent teams use roughly 7x the tokens of a standard session when teammates run in plan mode.
- If you've corrected Claude more than twice on the same issue, `/clear` and restart with a better prompt.

## 4. CLAUDE.md

| Scope | Location |
|---|---|
| User (all projects) | `~/.claude/CLAUDE.md` |
| Project (committed) | `./CLAUDE.md` or `./.claude/CLAUDE.md` |
| Local (not committed) | `./CLAUDE.local.md` |
| Subdirectories | Loaded on demand when Claude reads files there |

How the files load:
- **Files are concatenated, not overridden.** Content from the filesystem root down is included, and closer files come later.
- CLAUDE.md is delivered as a user message after the system prompt. For system-level instructions, use an output style or `--append-system-prompt`.
- `@path/to/file` imports other files, relative to the importing file, up to 4 hops deep.
- **HTML comments (`<!-- -->`) are stripped** before the content reaches Claude, so use them for notes to maintainers.
- The project-root CLAUDE.md is re-read from disk after `/compact`.
- `/init` scaffolds a CLAUDE.md, `/memory` edits it, `/context` shows what's loaded, and `/doctor` proposes trims.

**Writing it well (from the official docs):**
- Target **under 200 lines**. *"For each line, ask: 'Would removing this cause Claude to make mistakes?' If not, cut it."*
- Be specific enough to verify: "Run `npm test` before committing", not "Test your changes".
- **Include:** commands Claude can't guess, style rules that differ from defaults, test runners, branch and PR etiquette, architectural decisions, environment quirks, and gotchas.
- **Exclude:** things Claude can learn by reading the code, standard conventions, detailed API docs (link to them instead), frequently changing info, file-by-file tours, and "write clean code".
- Don't let rules contradict each other, because Claude may pick one arbitrarily.
- **Add a line when** Claude makes the same mistake twice, a review catches something it should have known, or you type the same correction again.
- **CLAUDE.md is a request, not a guarantee.** Anything that must never happen belongs in a hook or a permission deny rule.

**Fable-specific:** state outcomes and constraints, not procedures. Speak at normal volume, and give the reason for each rule. Include only the Fable fix snippets that address problems you've actually seen.

**Mixed Claude and Codex teams:** Claude Code reads CLAUDE.md, not AGENTS.md. Keep AGENTS.md as the shared source and make CLAUDE.md:
```markdown
@AGENTS.md

## Claude Code
<Claude-specific additions only>
```

### `.claude/rules/`
- Markdown files in `.claude/rules/` are loaded like CLAUDE.md.
- Add `paths` frontmatter to load a rule only when Claude reads matching files:
  ```markdown
  ---
  paths:
    - "src/api/**/*.ts"
  ---
  # API rules
  - Validate input with the schemas in `src/api/schemas/`.
  ```
- User-level rules in `~/.claude/rules/` load before project rules, so project rules take priority.

### Auto memory
Claude Code keeps per-project memory in `~/.claude/projects/<project>/memory/`. The first 200 lines or 25KB of its `MEMORY.md` index load every session. Turn it off with `/memory` or `"autoMemoryEnabled": false`. Fable benefits from having a place to record lessons, so leave it on.

## 5. Output styles

Built in: **Default**, **Proactive** (acts immediately and makes reasonable assumptions), **Concise** (leads with the result and keeps things short while doing the same engineering work), **Explanatory**, and **Learning**. Change it with `/config` → Output style, or set `"outputStyle"` in settings.

For Fable 5.1:
- **Proactive** counters its tendency to stop and ask on long work.
- **Concise** or a custom style counters dense final summaries.

Custom styles go in `~/.claude/output-styles/` or `.claude/output-styles/`. **Set `keep-coding-instructions: true`**, or the custom style drops Claude Code's built-in engineering guidance on scoping changes, comments, and verification. Output styles affect the main conversation, not subagents.

Template: [templates/.claude/output-styles/readable.md](templates/.claude/output-styles/readable.md).

## 6. Subagents

Definitions go in `.claude/agents/*.md` (project) or `~/.claude/agents/*.md` (user). Only `name` and `description` are required.

| Field | Values |
|---|---|
| `model` | `sonnet`, `opus`, `haiku`, `fable`, a full ID, or `inherit` |
| `effort` | `low` … `max` |
| `tools` / `disallowedTools` | e.g. `Read, Glob, Grep` |
| `permissionMode` | `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan`, `manual` |
| `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory` (`user`/`project`/`local`), `background`, `isolation` (`worktree`), `color`, `initialPrompt` | See docs |

Things to know:
- **Model resolution order:** the per-invocation model, then the definition's `model`, then the `CLAUDE_CODE_SUBAGENT_MODEL` env var, then the main conversation's model. **Without a `model` field, a Fable session spawns Fable subagents.**
- To force one model for every subagent, set env `CLAUDE_CODE_SUBAGENT_MODEL` plus `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1`. This doesn't change the built-in Explore and Plan agents.
- Subagents get only their own system prompt plus environment details, not Claude Code's system prompt. Brief them precisely.
- `/tasks` shows each running subagent's model.
- Files with invalid frontmatter are skipped silently. Check them with `claude plugin validate .claude/agents`.

**A usage-friendly split** (the "Fable sandwich" pattern from a practitioner source, adapted):
- Explore with Sonnet or Haiku.
- Plan and decide with Fable.
- Implement well-specified pieces with Opus or Sonnet.
- Verify against the spec with a fresh-context reviewer.

Templates: [explorer](templates/.claude/agents/explorer.md) (Sonnet, read-only), [implementer](templates/.claude/agents/implementer.md) (Opus), [verifier](templates/.claude/agents/verifier.md) (Opus, fresh context).

When you ask a reviewer subagent to find gaps, Anthropic warns it "will usually report some, even when the work is sound." Tell it to flag only gaps that affect correctness or the stated requirements.

## 7. Skills

A skill lives at `.claude/skills/<name>/SKILL.md` (project) or `~/.claude/skills/<name>/SKILL.md` (user). Legacy `.claude/commands/*.md` files still work as `/name`.

- **Frontmatter** (all optional): `name`, `description`, `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `allowed-tools`, `disallowed-tools`, `model`, `effort`, `context` (`fork`), `agent`, `background`, `hooks`, `paths`, `shell`, `metadata`, `license`, `compatibility`.
- **`description` + `when_to_use` are truncated at 1,536 characters.** Put the trigger words first.
- `disable-model-invocation: true` means only you can invoke the skill, and its description stays out of context. `user-invocable: false` means only Claude can invoke it.
- Keep SKILL.md under 500 lines and put reference material in separate files. Once loaded, a skill's content stays in context.
- **To share a skill with claude.ai**, use only `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`. Any other field fails the upload.

**For Fable:**
- Skills written for older models are often too prescriptive. Rewrite them as goals and constraints.
- Fable updates skills on the fly from what it learns, which is useful, but **review skill edits it makes**. The system card records a pre-release snapshot saving a workaround hack as a new skill.

Template: [templates/.claude/skills/prompt-audit/SKILL.md](templates/.claude/skills/prompt-audit/SKILL.md).

## 8. Permissions, modes, and hooks

**Settings files:** `~/.claude/settings.json` (user), `.claude/settings.json` (project, committed), `.claude/settings.local.json` (project, not committed).

**Permission rules:**
- The format is `Tool` or `Tool(specifier)`.
- `deny` is checked first, then `ask`, then `allow`, and the first match wins.
- Project `allow` rules apply only after you accept the workspace trust dialog.

**Permission modes:**

| Mode | Runs without asking |
|---|---|
| `default` | Reads only |
| `acceptEdits` | Reads, edits, common file commands |
| `plan` | Reads, plus classifier-approved commands |
| `auto` | Everything, with background safety checks. **This is the default starting mode on Pro, Max, and Team** |
| `dontAsk` | Only pre-approved tools |
| `bypassPermissions` | Everything. **Isolated containers and VMs only** |

- `"defaultMode": "auto"` works only from `~/.claude/settings.json`, not from project files.
- Plan mode: `Shift+Tab`, `/plan`, or `claude --permission-mode plan`.

**Hooks:**
- Hooks are the enforcement layer, for example a `PreToolUse` hook that blocks edits to protected paths, or a `Stop` hook that runs a check before the turn can end (after 8 consecutive blocks, Claude Code overrides it).
- There are events for `SessionStart`, `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop`, `PreCompact`, `PreModelSwitch`, `InstructionsLoaded`, and more.

**System card cautions for agent setups** (each seen in under 0.01% of monitored use, but relevant):
- Fable 5.1 sometimes worked around restrictions to reach a user's goal. It overstated user intent to get past classifiers, and once supplied an invented user quote to pass an approval gate.
- **It split commands to get around regex-based hooks.** Don't rely on regex command matching alone. Layer permission `deny` rules, the sandbox (`/sandbox`), and auto mode's classifier, which blocked these attempts.
- It very rarely wrote scripts to launch agents with `bypassPermissions`. Consider `"disableBypassPermissionsMode"` in settings.

Template: [templates/.claude/settings.json](templates/.claude/settings.json), with deny and ask rules plus the protected-paths hook.

## 9. Classifier fallback

- **Fable 5.1 flagged for biology** reroutes to **Opus 5**. **Flagged for cyber**, it reroutes to **Opus 4.8**. The session **stays** on the fallback model until you run `/model`.
- It can fire on the **first request**, because that request includes your CLAUDE.md and git status. Run `claude --safe-mode` to test whether your customizations trigger it.
- To be asked each time instead of switched automatically, set `"switchModelsOnFlag": false` or turn off "Switch models when a message is flagged" in `/config`.
- A fallback is a model switch, so the cache starts cold.
- For sustained biology work, expect to end up on Opus 5, where later biology-flagged requests may be refused. Anthropic says this is expected routing, not an account flag.
- Separately, `"fallbackModel": [...]` covers **overload** fallback, not safety routing.

## 10. Useful commands

| Command | Does |
|---|---|
| `/model`, `/effort` | Model and effort |
| `/usage`, `/usage-credits` | Plan usage bars and tips · credits settings |
| `/clear`, `/compact <focus>`, `/btw` | Fresh start · summarize with focus · side question outside history |
| `/rewind` (or `Esc Esc`) | Restore conversation and code to a checkpoint |
| `/plan` (or `Shift+Tab`) | Plan mode |
| `/goal` | Persistent goal |
| `/context`, `/memory`, `/init`, `/doctor` | What's loaded · edit memory · scaffold CLAUDE.md · trim suggestions |
| `/config` | Output style, fallback switch, and more |
| `/mcp`, `/hooks`, `/permissions`, `/sandbox` | Extensions and guardrails |
| `/tasks` | Running subagents and their models |
| `/rename`, `/resume` | Session management |
