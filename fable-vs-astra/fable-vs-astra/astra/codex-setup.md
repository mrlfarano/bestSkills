# GPT-6 Astra in Codex (ChatGPT sign-in)

Setup and configuration for the Codex desktop app, CLI, and IDE extension on a ChatGPT subscription. The config keys below come from the official config reference at learn.chatgpt.com as of 2026-09-11. Many older blog posts use keys that no longer work, so check before copying from elsewhere.

## 1. Sign in and version

```bash
codex login            # opens the browser; choose "Sign in with ChatGPT"
codex login status     # confirm which sign-in method is active
codex --version        # Astra needs 0.153.0 or later
```

- Credentials are cached in `~/.codex/auth.json` or your OS credential store, and the CLI and IDE extension share them.
- Signing in with ChatGPT uses your plan's allowance. Signing in with an API key bills per use.
- Codex cloud requires ChatGPT sign-in, but **cloud tasks don't run Astra**. They run GPT-5.6 Sol, and you can't change that default.

| Surface | Astra available? |
|---|---|
| ChatGPT desktop app / ChatGPT web (Work) | Yes |
| Codex CLI | Yes |
| Codex IDE extension | Yes |
| Codex cloud | **No** |

If Astra is missing from the picker on an eligible plan, update Codex first. There's a known Windows desktop issue tracked as openai/codex #42853.

## 2. Choosing model and effort

- **CLI:** run `/model` to pick the model and effort, or start with `codex -m gpt-6-astra`. `/status` shows the active model, context remaining, and usage.
- **IDE:** use the model switcher below the composer.
- **Desktop / Work:** use the Power presets (Astra Light / Medium / Extra High), or **Advanced** for an exact model and effort.

**Astra's settings in the Codex model catalog:**

| Setting | Value |
|---|---|
| Default reasoning effort | **`low`** |
| Supported efforts | `low`, `medium`, `high`, `xhigh`, `max`, `ultra` (auto-delegation). `none` is not supported |
| Default verbosity | `low` |
| Context window in Codex | **272K default, 872K max** (the API allows 1.05M) |
| Parallel tool calls | Yes |
| Fast tier | "2x speed, increased usage". Uses credits at **2.5x** |

**Picking an effort level:**
- `low`: well-scoped edits, lookups, small fixes
- `medium`: everyday feature work that needs some planning
- `high`: the practitioner-recommended default for real coding tasks
- `xhigh` or `max`: hard architecture decisions, stubborn debugging loops, big migrations
- `ultra`: work that splits cleanly into parallel parts

The default of `low` is tuned for saving allowance, not for hard work. If Astra seems shallow, check the effort level before rewriting your prompt.

**Fast mode:** toggle with `/fast on|off|status`. To make it the default, set `service_tier = "fast"`. The `[features] fast_mode` flag is on by default, so it only matters if you've turned it off.

**Experimental context management** (Plus and Pro with ChatGPT sign-in only; off by default): Astra keeps notes across context windows and can search earlier messages and tool results in the same task.
```toml
[features]
context_management.experimental_mode = true
```

## 3. `config.toml`

**Where config comes from, highest priority first:**
1. CLI flags and `-c/--config` overrides
2. Project `.codex/config.toml` (the closest one wins; **trusted projects only**)
3. A profile file selected with `--profile` (`~/.codex/<name>.config.toml`)
4. User config `~/.codex/config.toml`
5. Cloud-managed defaults
6. `/etc/codex/config.toml`
7. Built-in defaults

**Key settings:**

| Key | Values / notes |
|---|---|
| `model` | `"gpt-6-astra"`, `"gpt-5.6-sol"`, `"gpt-5.6-terra"`, `"gpt-5.6-luna"` |
| `model_reasoning_effort` | `low` … `ultra` (see above) |
| `plan_mode_reasoning_effort` | Effort used in `/plan` |
| `model_verbosity` | Astra supports it; default `low` |
| `personality` | `"friendly"`, `"pragmatic"`, `"none"` (also `/personality`) |
| `approval_policy` | `"on-request"` for interactive use, `"never"` for non-interactive runs, or `{ granular = { ... } }`. **`"untrusted"` is no longer supported; `"on-failure"` is deprecated** |
| `sandbox_mode` | `"read-only"` (default), `"workspace-write"`, `"danger-full-access"` |
| `web_search` | `"cached"` (default), `"indexed"`, `"live"`, `"disabled"` |
| `project_doc_max_bytes` | AGENTS.md size cap, default 32768 |
| `project_doc_fallback_filenames` | Other filenames to read where no AGENTS.md exists, e.g. `["CLAUDE.md"]` |
| `model_auto_compact_token_limit` | Top-level key. The `[model_settings]` table some blogs show is not in the reference |
| `[agents] default_subagent_model` / `default_subagent_reasoning_effort` | Subagent model and effort |
| `[features] memories` | Local memories |

A commented starter file is at [templates/.codex/config.toml](templates/.codex/config.toml).

### Profiles are separate files now

Since Codex 0.134, `--profile <name>` loads `~/.codex/<name>.config.toml`. Legacy `[profiles.<name>]` tables and the top-level `profile = "<name>"` selector are no longer used, and Codex rejects them with migration guidance. Move each profile into its own file:

```toml
# ~/.codex/deep.config.toml   ->   codex --profile deep
model = "gpt-6-astra"
model_reasoning_effort = "xhigh"
approval_policy = "on-request"
```

Templates: [templates/.codex/deep.config.toml](templates/.codex/deep.config.toml) for hard interactive work, and [templates/.codex/unattended.config.toml](templates/.codex/unattended.config.toml) for `codex exec` runs.

## 4. AGENTS.md discovery

1. **Global:** in `~/.codex` (or `$CODEX_HOME`), Codex reads `AGENTS.override.md` if it exists, otherwise `AGENTS.md`. Only one file is used at this level. **This file is where your ChatGPT custom instructions live in Codex.**
2. **Project:** Codex walks from the project root (usually the Git root) down to your current directory. In each directory it reads the first file it finds among `AGENTS.override.md`, `AGENTS.md`, and the names in `project_doc_fallback_filenames`, so at most one file per directory.
3. **Merge:** the files are concatenated from the root down, so **files closer to your working directory appear later and take precedence**. Files below your working directory aren't read.
4. **Size cap:** loading stops at `project_doc_max_bytes` (32 KiB by default). Empty files are skipped.
5. **When it loads:** the chain is rebuilt on every run, which in the TUI means once per session, so there's no cache to clear.

**To see what loaded:**
```bash
codex --ask-for-approval never "Summarize the current instructions."
```

`/init` generates an AGENTS.md scaffold. Review it before keeping it, since Astra follows every line.

**Code review rules:** add a `## Code Review Rules` section to the AGENTS.md closest to the code it governs. OpenAI's guidance: *"Keep rules concise, explain the behavior to flag and any safe path or exception, and reserve formatting and lint checks for CI."*

### Writing AGENTS.md for Astra

- **Put project facts in it:** build, test, and lint commands, the layout, conventions that aren't visible in the code, environment quirks, and where the risky areas are.
- **Leave out generic behavior rules.** Codex's built-in Astra prompt already covers autonomy, prose style, PR descriptions, test calibration, `rg` usage, and continuing after compaction.
- **Every "ask before…" line is a real gate.** Keep only the ones you want enforced, and say *why*.
- **Explain boundaries instead of just prohibiting.** For example, write "Don't edit `migrations/` — they're generated by `make db-gen`" rather than "NEVER touch migrations".
- **One source of truth per rule.** Contradictions between global, root, and nested files make Astra stop.
- **Mixed Claude/Codex teams:** either keep AGENTS.md as the canonical file and have CLAUDE.md import it (`@AGENTS.md`), or set `project_doc_fallback_filenames = ["CLAUDE.md"]`. The fallback only applies in directories that have no AGENTS.md.

Templates: [templates/AGENTS.md](templates/AGENTS.md), [templates/AGENTS.unattended.md](templates/AGENTS.unattended.md), [templates/global-AGENTS.md](templates/global-AGENTS.md).

## 5. Skills

- A skill is a directory with a `SKILL.md` file (frontmatter `name` and `description`, both required) plus optional scripts and reference files. It follows the open standard at agentskills.io.
- **Locations:** `$CWD/.agents/skills`, parent directories up to `$REPO_ROOT/.agents/skills`, `$HOME/.agents/skills`, and `/etc/codex/skills`.
- **Invoking:** explicitly with `/skills` or `$skill-name`, or implicitly when your task matches the skill's `description`. Put the key use case and trigger words at the **start** of the description, because the listing gets truncated. The skill list is capped at about 2% of context (`skills.max_context_tokens`, maximum 10000).
- **Creating:** `$skill-creator`.
- **Astra caveat:** vague or conflicting skill guidance can make Astra pause early. Say plainly in each skill whether approval is actually required. Codex's Astra prompt adds: *"If a skill does not explicitly require approval, default to proceeding within the user's authorized scope rather than asking for confirmation based on an inferred requirement."*
- Custom prompts are deprecated; use skills for reusable prompts.

Template: [templates/.agents/skills/instruction-audit/SKILL.md](templates/.agents/skills/instruction-audit/SKILL.md). It audits your AGENTS.md, skills, and custom instructions for lines that cause Astra to pause.

## 6. MCP

```bash
codex mcp add context7 -- npx -y @upstash/context7-mcp
codex mcp add <name> --env VAR=VALUE -- <stdio command>
```

- MCP servers are configured under `[mcp_servers.<name>]` in `~/.codex/config.toml` or a trusted project's `.codex/config.toml`.
  - Stdio servers use `command`, `args`, `env`, and `cwd`.
  - HTTP servers use `url` and `bearer_token_env_var`.
  - Any server can also take `enabled_tools`, `disabled_tools`, and `tool_timeout_sec`.
- `/mcp` lists the active servers.
- **Every MCP server adds context to every message and uses allowance.** Enable only what the project needs, and trim tools with `enabled_tools`.

## 7. Subagents

- Subagents inherit the parent's model and effort unless you configure them. **On Astra that means every subagent draws down credits at Astra's rate.**
- Local Codex delegates when you ask, or when AGENTS.md or a skill requests it. `ultra` delegates on its own initiative.
- The CLI commands `/agent` and `/subagents` switch between agent threads.

```toml
[agents]
default_subagent_model = "gpt-5.6-terra"
default_subagent_reasoning_effort = "high"
```

## 8. Memories

Local memories are off by default. Enable them in Settings > Personalization or with `[features] memories = true`. Use `/memories` to control them per chat. They're stored in `~/.codex/memories/`. Keep rules that must always apply in AGENTS.md, not in memories.

## 9. Useful commands

| Command | Does |
|---|---|
| `/model` | Model and effort |
| `/status` | Model, approvals, context remaining, usage limits |
| `/plan` | Plan before acting |
| `/goal` | Set a persistent goal (edit, pause, resume, clear) |
| `/review` · `/diff` | Review the working tree · show the diff |
| `/compact` | Summarize to free context |
| `/init` | AGENTS.md scaffold |
| `/skills` · `/mcp` · `/memories` | Browse skills · list MCP tools · memory controls |
| `/permissions` · `/approve` | Change what runs without asking · retry an auto-denied action |
| `/personality` · `/fast` | Communication style · Fast tier |
| `/new` · `/resume` | New or saved chat |
| **Enter** / **Tab** while it's working | Steer the current turn / queue for the next turn |

## 10. Safety pauses

Astra runs with asynchronous safety monitoring in Codex and Work. A pause can land after the step that triggered it.

| Where | What happens |
|---|---|
| Codex desktop and Work (with findings flow) | Review the findings, then resume |
| **Codex CLI and mobile** | **The task ends.** No findings or resume |
| ZDR, modified abuse monitoring, or non-US data residency | The task ends |

For long CLI runs, keep state on disk (the `PROGRESS.md` pattern in [templates/AGENTS.unattended.md](templates/AGENTS.unattended.md)) so an ended task can be restarted without losing work.

## 11. Allowance checklist

- [ ] Use Terra or Luna for routine edits, and Astra for the hard parts
- [ ] Set effort per task; don't leave everything on `xhigh`
- [ ] Point subagents at `gpt-5.6-terra`
- [ ] Keep AGENTS.md focused (well under 32 KiB) and skill descriptions tight
- [ ] Disable MCP servers you aren't using
- [ ] Ask for output sized to what you need
- [ ] Check `/status` before starting a long task
