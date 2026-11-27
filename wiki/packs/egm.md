# egm

- **Kind:** pack
- **Harness:** portable
- **Skills:** drift, review, spec
- **Updated:** 2026-11-27

A lean take on Google's elephant-goldfish model: write a spec, review against it, watch for drift. Input is named in the body (a spec path, a folder, an idea), not a slash-command slot. `review` uses plugin agents named `egm-lite:<name>` when they exist. Otherwise it spawns a general subagent and points it at `egm/egm/agents/<name>.md`, which is `../../agents/` from `skills/review`, including through the symlink. `spec` still points at the sibling `review` skill with `../review`.

Source: `egm/egm/skills/*/SKILL.md`.
