# Optional global installer

For agents, use [AGENT-SETUP.md](AGENT-SETUP.md) and merge files directly. (Both pages live in `docs/`; the paths below are relative to the pack root.) The script only handles global setup, not project instruction files. The instructions below describe its fixed installation behavior.

# Install once, then use your usual projects

This starter needs no project details. It adds concise working preferences and one instruction-audit skill per coding tool. It improves guidance around task completion, scope, verification, readability, and unexpected pauses. Results still depend on the task and existing instructions.

## Claude Code or Codex

Download or receive the **whole folder**, extract it, and open a terminal at its root. With Python 3.8 or later installed, run one command:

```bash
python3 installer/install.py install --tool both
```

Use `--tool claude` or `--tool codex` to install only one. On Windows, use `py -3` instead of `python3`. Python is the only installer dependency. You still need your coding tool installed and signed in.

Start a **new session** after installation. Select Fable 5.1 or GPT-6 Astra in your tool when your plan supports it; model selection and billing remain under your control. The preferences apply to other models used in the same coding tool too.

| Installed component | Default destination | When it applies |
|---|---|---|
| Claude working preferences | `~/.claude/CLAUDE.md`, within a marked section | New Claude Code sessions in any project |
| Fable instruction audit | `~/.claude/skills/fable-pack-audit/SKILL.md` | Ask for `/fable-pack-audit`, or when its skill description matches |
| Codex working preferences | `~/.codex/AGENTS.md`, within a marked section | New Codex sessions in any project |
| Astra instruction audit | `~/.agents/skills/astra-pack-audit/SKILL.md` | Ask for `$astra-pack-audit`, or when its skill description matches |

The installer respects `CODEX_HOME` and `CLAUDE_CONFIG_DIR` for configuration roots. Codex user skills remain under `~/.agents/skills`. Defaults follow the official [Codex instruction discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md) and [Claude Code memory](https://code.claude.com/docs/en/memory) locations.

The audit skills propose changes for review; installing them does not make them rewrite your existing instructions. The baseline leaves model, effort, subagent models, permissions, hooks, and project files unchanged. Existing task and project rules still apply. The optional advanced templates cover those settings when you want them.

## Verify it loaded

In a fresh coding session, ask:

> List the global instruction files you loaded and summarize the Working preferences from the Fable/Astra resource pack. Do not edit files or run the audit yet.

Check that the corresponding global path above is listed. Then try one normal task. If an existing rule conflicts with the starter, run the installed audit skill and review its proposed changes.

If Codex has a non-empty global `AGENTS.override.md`, the installer stops because that file shadows `AGENTS.md`. Merge the [Codex starter](../astra/templates/global-AGENTS.md) into the active override manually, preserving its rules. The installer also stops on locally edited pack blocks, conflicting skill files, or symlinked destination files.

## ChatGPT or Claude chat

For browser/mobile chat apps, there is no local-file auto-install. Open the relevant file and paste its **entire contents** into account custom instructions, merging with any existing preferences:

- Claude: [fable/chat-instructions.txt](../fable/chat-instructions.txt) → Settings → Instructions for Claude.
- ChatGPT: [astra/chat-instructions.txt](../astra/chat-instructions.txt) → Settings → Personalization → Custom instructions.

Both files contain only ready-to-paste instructions, with no placeholders. They are under 1,500 characters before customization. Check the field limit in your app. Start a new chat after saving. Account-level preferences affect other models too; use a dedicated project's instructions if you want to limit their scope. Do not assume web settings automatically synchronize into a coding client's local files.

## Preview, update, or remove

```bash
python3 installer/install.py install --tool both --dry-run
python3 installer/install.py uninstall --tool both --dry-run
python3 installer/install.py uninstall --tool both
```

Re-running installation from the same pack is safe: it does not duplicate instructions. Text outside the marked block is preserved, and existing files get uniquely named adjacent backups before changes. Uninstall removes the unchanged pack block and unchanged installed skill files, retaining other content, backups, and empty directories. If you edited a pack block or skill, the installer preserves it and asks you to merge manually. Keep the original pack for uninstalling that version before adopting changed starter content.

Close sessions that might be editing these files during installation. The installer preflights conflicts, but is not a multi-file transaction: an unexpected disk error can leave a partial installation. It prints changes and backup paths so you can inspect or restore them. A dry run only checks the plan; it does not test write permissions.

## Optional project and advanced setup

Add project commands, architecture decisions, and required boundaries later using the [Claude templates](../fable/templates/README.md) or [Codex templates](../astra/templates/README.md). Unattended workflows, protected-path hooks, custom subagent models, and config profiles require deliberate setup and are not part of the global starter.

The rest of the pack is reference material. Use the [comparison](COMPARISON.md), model-specific troubleshooting guides, and [evaluation worksheet](EVALUATION.md) as needed. You can share the complete folder; recipients only need this page to start.
