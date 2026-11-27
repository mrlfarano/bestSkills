# Claude Fable 5.1 templates

For a starter with no placeholders, use [AGENT-SETUP.md](../../docs/AGENT-SETUP.md). Agents can merge `global-CLAUDE.md` into the active project or global file and install the audit skill directly. An existing project `claude.md` can remain the source when its loading or import is verified; see the setup guide's filename-casing rules. The fuller project templates below are optional.

These are adapted pack recommendations. Fill in the `<placeholders>` and select only the rules you need. Copy a file only when its destination does not exist; otherwise merge the selected content, preserving existing settings, hooks, permission rules, and project facts. Review the resulting diff before use. HTML comments (`<!-- -->`) in CLAUDE.md are removed before Claude sees the file.

For a temporary unattended setup, preserve the original CLAUDE.md, merge the unattended rules with the project's required facts and boundaries, and restore the original after the run while retaining any deliberate project updates. Do not replace existing instructions wholesale.

| Template | Copy to | Purpose |
|---|---|---|
| `CLAUDE.md` | `<repo>/CLAUDE.md` | Project facts plus a few Fable-tuned working rules for interactive sessions |
| `CLAUDE.unattended.md` | `<repo>/CLAUDE.md` for the run | Long runs with nobody watching. Pairs with the protected-paths hook |
| `global-CLAUDE.md` | Active project Claude instructions, or `~/.claude/CLAUDE.md` for personal defaults | Ready-to-use working preferences; merge only where needed |
| `claude-ai-instructions.md` | claude.ai Settings and Project instructions | Account-wide instructions and three example projects |
| `.claude/settings.json` | `<repo>/.claude/settings.json` | Deny and ask rules plus the protected-paths hook |
| `.claude/protected-paths.txt` | `<repo>/.claude/protected-paths.txt` | Paths the hook blocks edits to, one per line |
| `.claude/hooks/protect-paths.sh` | `<repo>/.claude/hooks/protect-paths.sh` | The `PreToolUse` hook script |
| `.claude/agents/explorer.md` | `.claude/agents/` or `~/.claude/agents/` | Read-only search on Sonnet, so a Fable session doesn't spend Fable on exploration |
| `.claude/agents/implementer.md` | same | Well-specified implementation on Opus |
| `.claude/agents/verifier.md` | same | Fresh-context check against the spec on Opus |
| `.claude/output-styles/readable.md` | `.claude/output-styles/` or `~/.claude/output-styles/` | Progress updates and readable summaries, applied as a system-level style |
| `.claude/skills/prompt-audit/` | `.claude/skills/` or `~/.claude/skills/` | Audits CLAUDE.md, rules, skills, agents, and styles for patterns that hold Fable back. Its frontmatter also works as a claude.ai upload |

## Notes

- **Hook setup.** Requires Bash and Python 3. Keep `.claude/protected-paths.txt` present; uncomment and customize entries before use. An empty/comment-only list protects nothing. Entries are literal project-relative paths, not globs. Relative tool paths resolve from the tool invocation's working directory; list entries resolve from the project root. The hook normalizes paths and resolves symlinks. Invalid input, missing configuration, or a missing interpreter blocks the edit.

- **Models in the agent files.** The agents set `model` on purpose. Without it, subagents inherit Fable from the main session, which on Pro means usage credits. On Max you can switch them to `fable` or `inherit` if your weekly Fable budget allows.
- **Where the model is set.** `settings.json` doesn't set `model`, so each person chooses one with `/model`. Committing `"model": "fable"` would bill Pro teammates' usage credits.
- **The hook has limits.** It checks Edit/Write/MultiEdit calls with a `file_path` and NotebookEdit calls with a `notebook_path`; it does not control Bash, other tools, hard-link aliases, or filesystem changes between checking and writing. Claude Code applies its own bypass detection to permission `deny` rules, watching for `sed -i`, `cat >`, or heredocs routing around a denied edit, so a path that must hold belongs in a deny rule with this hook as a second layer. It is an additional check, not a filesystem security boundary. For paths that must remain immutable, enforce restrictions through the sandbox or OS filesystem permissions as well as applicable tool deny rules.
