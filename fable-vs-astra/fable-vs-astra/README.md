# Fable vs Astra: Resource Pack

Guides, prompt snippets, and agent config templates for getting the best out of **Claude Fable 5.1** and **GPT-6 Astra** on consumer subscriptions: Claude Pro/Max with claude.ai and Claude Code, and ChatGPT Plus/Pro with ChatGPT and Codex.

**Ready for agents to use:** give the pack to your agent and ask it to follow [AGENT-SETUP.md](docs/AGENT-SETUP.md). It will inspect and merge the relevant defaults directly into the active project or global instruction files, preserving existing content. No script or project placeholders are required. [START-HERE.md](START-HERE.md) has a request you can paste, and ready-to-use chat instructions.

Researched **2026-09-11**, about a week after both models launched. Plan limits, rollout details, and tool versions are still changing. Each folder's `sources.md` lists what was checked directly and what came secondhand, so re-check anything marked unconfirmed before relying on it.

## Layout

```
fable-vs-astra/
├── README.md                  this file
├── START-HERE.md              give the pack to an agent; choose project or global setup
├── AGENTS.md / CLAUDE.md      entry points for agents reading this pack
│
├── docs/                      cross-model reference
│   ├── AGENT-SETUP.md         direct merge procedure, discovery, scopes, verification
│   ├── COMPARISON.md          side-by-side comparison, instructions that don't transfer, running both on one repo
│   ├── EVALUATION.md          compare results on your own tasks
│   └── INSTALLER.md           optional global-script setup and uninstall
│
├── installer/                 optional; Python 3.8+, no extra packages
│   ├── install.py             global installer
│   └── tests/                 installer and protected-path hook checks
│
├── fable/                     Claude Fable 5.1 (Anthropic)
│   ├── README.md              plans, key facts, which model when
│   ├── prompting-guide.md     behavior profile and how to prompt it
│   ├── prompt-snippets.md     Anthropic's tested fix prompts and where to put them
│   ├── claude-code-setup.md   /model, effort, usage, CLAUDE.md, subagents, skills, hooks, fallback
│   ├── claude-app-setup.md    claude.ai: effort, instructions, Projects, styles, memory
│   ├── chat-instructions.txt  paste-ready claude.ai instructions, no placeholders
│   ├── sources.md
│   └── templates/
│       ├── CLAUDE.md                  project, interactive
│       ├── CLAUDE.unattended.md       long runs with nobody watching
│       ├── global-CLAUDE.md           → ~/.claude/CLAUDE.md
│       ├── claude-ai-instructions.md  account and project instructions
│       └── .claude/
│           ├── settings.json          deny/ask rules and protected-paths hook
│           ├── protected-paths.txt
│           ├── hooks/protect-paths.sh
│           ├── agents/                explorer (Sonnet), implementer (Opus), verifier (Opus)
│           ├── output-styles/readable.md
│           └── skills/prompt-audit/SKILL.md
│
└── astra/                     GPT-6 Astra (OpenAI)
    ├── README.md              plans, key facts, which surface when
    ├── prompting-guide.md     behavior profile and how to prompt it
    ├── prompt-snippets.md     OpenAI's official fix prompts and where to put them
    ├── chatgpt-app-setup.md   picker, limits, custom instructions, Projects, Work, memory
    ├── codex-setup.md         sign-in, /model, effort, config.toml, AGENTS.md, skills, MCP
    ├── chat-instructions.txt  paste-ready ChatGPT custom instructions, no placeholders
    ├── sources.md
    └── templates/
        ├── AGENTS.md                  project, interactive
        ├── AGENTS.unattended.md       long codex exec runs
        ├── global-AGENTS.md           → ~/.codex/AGENTS.md (your Codex custom instructions)
        ├── chatgpt-custom-instructions.md
        ├── .codex/
        │   ├── config.toml            → ~/.codex/config.toml
        │   ├── deep.config.toml       profile: codex --profile deep
        │   └── unattended.config.toml profile: codex exec --profile unattended
        └── .agents/skills/instruction-audit/SKILL.md
```

## Quick start

For direct project or global setup, follow [START-HERE.md](START-HERE.md). The steps below are optional model and project configuration; they are not required to apply the baseline working preferences.

### Claude Fable 5.1
1. `claude update`. Version 2.1.260 or later fixes a Fable caching bug that burned through limits.
2. Check your plan. **On Pro, Fable runs only on usage credits.** On Max, up to 50% of your weekly limit can go to it.
3. Merge the selected `fable/templates/CLAUDE.md` and `.claude/` entries into existing project files; copy only files that do not already exist. Fill in placeholders and configure protected paths. See the [installation notes](fable/templates/README.md).
4. In a session, run `/model fable`, and try `/effort medium` for everyday work. Keep `high` or `xhigh` for hard problems.
5. When a behavior bothers you, look it up in `fable/prompting-guide.md` §11 and add the matching snippet.

### GPT-6 Astra
1. Update Codex to 0.153 or later, then run `codex login` with ChatGPT.
2. Check your plan. **Plus includes Astra in Codex and Work.** Its reported exclusion from Chat is unverified in this pack; re-check the picker before choosing a plan. The researched model catalog excludes Codex cloud.
3. Merge selected settings from `astra/templates/.codex/config.toml` into `~/.codex/config.toml`, and project facts from `AGENTS.md` into your repo's instructions. Copy only files that do not already exist. See the [installation notes](astra/templates/README.md).
4. Run `/model` to select `gpt-6-astra`. Start at the default effort and raise it when the task needs deeper analysis; compare results with the [evaluation worksheet](docs/EVALUATION.md).
5. If Astra keeps pausing, run the `instruction-audit` skill, then check `astra/prompting-guide.md` §10.

## How this pack was built

- **Prompt libraries include official excerpts and adapted prompts.** Individual notes identify adaptations and older-model guidance. Templates combine and rewrite guidance for particular workflows; they are pack recommendations, not verbatim vendor templates.
- **Config keys, frontmatter fields, and commands** come from the official Claude Code and Codex docs as of the research date. Keys that older blog posts still show but that no longer work are called out.
- **Templates are syntax-checked.** `settings.json` is valid JSON, and the TOML files load in Python's `tomllib`. They start small on purpose, because both models follow instruction files closely and every line costs context and allowance.
- **Synthesis and inference are labeled.** Examples include the claude.ai project-instruction advice and the example `config.toml` values, neither of which either vendor publishes.

Source access labels describe how a source was read, not whether a prompt or configuration was tested. Both source lists define the same evidence labels. Use [EVALUATION.md](docs/EVALUATION.md) to compare the models on your own tasks.

## Pack checks

Run `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s installer/tests -v` from the pack root for installer and protected-path hook regression checks. Installer tests use an in-memory filesystem to check merging, repeated installation, uninstall, backups, and conflict handling without changing your real configuration. Hook checks cover normalized paths, nested working directories, similar unprotected names, malformed tool input, and missing configuration. The hook requires Bash and Python 3. These tests do not establish live Claude Code or Codex integration compatibility.
