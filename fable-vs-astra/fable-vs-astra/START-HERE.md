# Give this pack to your agent

Ask your coding agent:

> Use this resource pack to improve the instructions for my current project. Read docs/AGENT-SETUP.md, inspect the existing instruction files, and merge the relevant defaults for the tools I use. Preserve project facts and approval rules. Make the edits directly; no installer is needed.

The agent should use project scope by default. For personal defaults across projects, say “apply this globally”; you can also request both scopes. Installing into a project does not require adding its commands or architecture details first: the ready-to-use working preferences can be merged on their own.

## Agent entry point

Read [AGENT-SETUP.md](docs/AGENT-SETUP.md). It covers:

- Merging into project `CLAUDE.md`, `.claude/CLAUDE.md`, or an existing `claude.md`, with filename discovery checked.
- Merging into the active project `AGENTS.md` or `AGENTS.override.md`.
- Applying personal defaults globally when requested.
- Avoiding duplicate rules across imports, global files, and project files.
- Installing reusable audit skills and selecting optional agents, styles, hooks, and profiles.
- Verifying the result and identifying anything that needs a new session.

Agents can read and edit the files directly. [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md) in this pack route agents to the setup guide; reading the pack does not itself authorize an installation.

## Ready-to-use content

| Content | Source |
|---|---|
| Claude working preferences, suitable for project or global scope | [global-CLAUDE.md](fable/templates/global-CLAUDE.md) |
| Codex working preferences, suitable for project or global scope | [global-AGENTS.md](astra/templates/global-AGENTS.md) |
| Claude chat instructions | [fable/chat-instructions.txt](fable/chat-instructions.txt) |
| ChatGPT chat instructions | [astra/chat-instructions.txt](astra/chat-instructions.txt) |

These files have no project placeholders. The fuller project templates remain available for commands, conventions, and environment details that you or the agent can establish from your repository.

## Chat apps

Merge the plain-text instructions into Claude's account instructions or ChatGPT's custom instructions. Use project instructions if you want them limited to one project. An agent with authorized app access can do this for you; otherwise paste the file yourself. Both texts are under 1,500 characters before customization.

## Optional script

People who prefer a command can use [installer/install.py](installer/install.py) for **global setup only**:

```bash
python3 installer/install.py install --tool both
```

Use `--tool claude` or `--tool codex` for one tool. Python 3.8+ is required; on Windows use `py -3`. See [INSTALLER.md](docs/INSTALLER.md) for backups, preview, limitations, and uninstall. The script does not merge project files.

After direct setup or scripted installation, start a new session and verify that the intended files load. Use the [evaluation worksheet](docs/EVALUATION.md) to check whether the changes help your actual work.
