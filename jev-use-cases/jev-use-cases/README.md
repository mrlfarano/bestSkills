# Jev Use Cases: Resource Pack

These are the skills, hooks, agents and the plugin behind the video **"7 Jev use cases for coding agents"**. Jev is TypeSafe's decision model. It answers yes/no, choice and score questions with a confidence value, and it's fast and cheap because it doesn't generate text.

Nothing here is tied to one stack or language. Drop the `.claude/` folder into the root of any project, then edit the two config files so they point at your own rules and specs.

## Setup

1. **Get a key.** Create an API key in the Vercel dashboard (**AI Gateway → API Keys**). Vercel only shows it once, so copy it right away. OpenRouter works too, but these scripts are set up for Vercel AI Gateway.
2. **Expose the key.** Either export it in the terminal you launch Claude from:
   ```sh
   export AI_GATEWAY_API_KEY=vck_...
   export TYPESAFE_API_KEY=$AI_GATEWAY_API_KEY
   export TYPESAFE_BASE_URL=https://ai-gateway.vercel.sh/typesafe
   ```
   or copy `.claude/settings.local.json.example` to `.claude/settings.local.json` and fill it in. That file is gitignored, so **never commit it**.
3. **Requirements:** `python3` for every hook and skill (standard library only), `git` for explore and triage, `uv` for the browser check (it pulls in Playwright), and Node 18+ for the compaction plugin.
4. **Configure** (see below): `.claude/jev-rules.json` and `.claude/jev-spec.json`.
5. **Check it works:**
   ```sh
   python3 .claude/hooks/jev.py "some state" "a yes/no question"   # real Jev call; prints a probability
   python3 .claude/hooks/test_jev_hooks.py                          # plumbing tests against a fake Jev; no key needed
   ```

Every hook **fails open**. If there's no key, Jev times out or the Gateway errors, the hook does nothing and Claude carries on as normal.

## The 7 use cases

| # | Use case | What it is | Files |
|---|---|---|---|
| 1 | **Faster compaction** | Plugin that replaces `/compact` with Jev deciding which messages and tool results to keep, verbatim. Patched to work with Vercel AI Gateway. | `plugins/fast-jev-compaction/` |
| 2 | **Jev as a judge** | After an edit to a spec doc, or to code the spec covers, a hook asks Jev whether each rule in the spec has a test and reports the gaps. The skill writes the missing tests. | `hooks/jev-spec-hook.py`, `skills/jev-spec-check/`, `jev-spec.json` |
| 3 | **Skill picker** | `UserPromptSubmit` hook. Jev reads every skill's name and description, picks one (or none) for your prompt, and tells Claude. | `hooks/jev-skill-pick.py` |
| 4 | **Faster Explore** | Keyword pre-filter over git-tracked source files, then Jev scores them 20 at a time. Claude opens only the top few. | `skills/jev-explore/` |
| 5 | **Cheap first pass before review** | Jev answers 7 yes/no risk questions about the diff (auth, money, schema, data loss, state, API contract, secrets). If all are "no", the review gets one critic round; otherwise it gets the full adversarial critic-vs-fixer loop. | `skills/adversarial-loop/`, `agents/adversarial-reviewer.md`, `agents/fixer.md` |
| 6 | **Browser testing** | Playwright lists every button and link on the page, Jev picks the next click toward a goal, and this repeats until the goal is done or blocked. It can run signed out or as any role, and Claude compares the result to your spec. | `skills/jev-browser-check/` |
| 7 | **Rule enforcer** | `PreToolUse` hook. It sends Jev the edit plus the rules that apply to that file path. If Jev is at least 80% sure a rule is broken, the edit is blocked with the rule quoted. At 50–80%, Claude gets a warning instead. It also checks `git commit` against commit rules. | `hooks/jev-rules.py`, `jev-rules.json` |

`hooks/jev.py` is the shared client that everything above imports.

## Configure

**`.claude/jev-rules.json`** (use case 7) holds your hard rules. Move the "never do X" lines from your CLAUDE.md here so they're enforced every time, instead of followed most of the time.
```json
{ "id": "no-db-from-frontend", "on": "edit", "paths": "^src/components/",
  "rule": "Frontend code never talks to the database directly.", "source": "CLAUDE.md" }
```
- `on` is `edit` or `commit`.
- `paths` is a regex on the edited file's project-relative path. Leave it out to apply the rule everywhere.
- `source` gets quoted in the block message.

The file ships with 4 generic examples. Replace them with your own.

**`.claude/jev-spec.json`** (use cases 2 and 6) lists the docs that hold your rules, for example an access matrix or business rules.
```json
{ "specs": [ { "spec": "docs/PERMISSIONS.md", "watch": "(^|/)(routes|api)/" } ],
  "tests": "optional regex for test files" }
```
- **`spec`:** every markdown list item and table row in it counts as one rule. Table rows are read together with their header, so an access matrix like `| Endpoint | Guest | Admin |` works as is.
- **`watch`:** editing a file whose path matches this regex (or the spec itself) triggers the hook.
- **`tests`:** optional. The default picks up `tests/`, `__tests__/`, `*.test.*`, `*.spec.*` and `test_*.py`.

**The skill picker** needs no config. It reads whatever is in `.claude/skills/`.

**Browser check sign-in:** use a saved Playwright session at `.playwright/auth-<role>.json`, or set `JEV_<ROLE>_USER` / `JEV_<ROLE>_PASSWORD` and it signs in through `/login` and saves the session. Only use test accounts. `.playwright/` is gitignored because it holds session cookies.

## Installing the compaction plugin (use case 1)

The plugin lives in the project folder rather than the marketplace, so Claude Code has to be told about it:

- In `.claude/settings.local.json`, set `extraKnownMarketplaces.fast-jev-compaction.source.path` to the **absolute** path of `.claude/plugins/fast-jev-compaction`, and turn on `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1` (see the example file). Or just ask Claude: *"register the plugin in .claude/plugins/fast-jev-compaction in my settings"*.
- Restart Claude, then run `/compact`.

## Tuning (env vars)

| Var | Default | What |
|---|---|---|
| `JEV_TIMEOUT` | 3 | seconds per hook call |
| `JEV_LOG` | off | path; one JSON line per call (latency, cost, errors) |
| `JEV_SKILL_THRESHOLD` | 0.6 | minimum confidence to suggest a skill |
| `JEV_RULES_BLOCK` / `JEV_RULES_WARN` | 0.8 / 0.5 | rule enforcer thresholds |
| `JEV_TRIAGE_LOW` | 0.2 | any risk at or above this → full review |
| `JEV_EXPLORE_EXT` | common source extensions | regex of file types explore ranks |
| `JEV_BASE_URL` / `JEV_LOGIN_PATH` | `http://localhost:3000` / `/login` | browser check |
| `JEV_PARALLEL` | 4 | concurrent Jev calls in batch scripts |
| `JEV_RETRIES` | 0 | retries on Gateway 429 |
| `JEV_MODEL` | `typesafe-ai/jev` | model id |
