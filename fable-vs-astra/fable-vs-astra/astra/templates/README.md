# GPT-6 Astra templates

For a starter with no placeholders, use [AGENT-SETUP.md](../../docs/AGENT-SETUP.md). Agents can merge `global-AGENTS.md` into the active project or global instruction file and install the audit skill directly. The fuller project templates below are optional.

These are adapted pack recommendations. Fill in the `<placeholders>` and select only the rules you need. Copy a file only when its destination does not exist; otherwise merge selected entries while preserving existing configuration and project instructions. Review the resulting diff before use. Codex sends the text of every AGENTS.md in the chain to the model, up to a combined 32 KiB by default, so delete unused placeholder lines.

An `AGENTS.override.md` replaces the same-directory `AGENTS.md`; it is not an additive overlay and does not expire after one run. Preserve any existing override, include the project's required facts and boundaries in the temporary file, and remove the temporary file or restore the previous override after the run. Start a new session to reload the instruction chain. See [official discovery rules](https://learn.chatgpt.com/docs/agent-configuration/agents-md).

| Template | Copy to | Purpose |
|---|---|---|
| `AGENTS.md` | `<repo>/AGENTS.md` | Project facts for interactive Codex work |
| `AGENTS.unattended.md` | Merge into `<repo>/AGENTS.md`, or prepare a temporary `AGENTS.override.md` as described above | Long `codex exec` runs with nobody watching |
| `global-AGENTS.md` | Active project AGENTS file, or global AGENTS file for personal defaults | Ready-to-use working preferences; merge only where needed |
| `chatgpt-custom-instructions.md` | ChatGPT > Settings > Personalization > Custom instructions | Two paste-ready versions for Chat and Work |
| `.codex/config.toml` | `~/.codex/config.toml` | User config for ChatGPT sign-in |
| `.codex/deep.config.toml` | `~/.codex/deep.config.toml` | Profile for hard interactive work (`codex --profile deep`) |
| `.codex/unattended.config.toml` | `~/.codex/unattended.config.toml` | Profile for unattended runs (`codex exec --profile unattended "…"`) |
| `.agents/skills/instruction-audit/` | `~/.agents/skills/` or `<repo>/.agents/skills/` | Finds instructions that make Astra pause or stall |

## Why these files are short

Codex's built-in Astra system prompt already covers autonomy, prose style, test calibration, PR descriptions, and continuing after compaction. Astra also follows file instructions literally. These templates therefore hold project facts and the rules you actually want enforced, and leave out generic behavior guidance. See [../prompting-guide.md](../prompting-guide.md#5-clean-up-your-instruction-files).
