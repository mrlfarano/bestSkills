> Bundled in mod-orchestrator: this is the mod's original documentation. `/mods info assumption-tracker` lists what changed in the bundle (tool names, settings now in mods.json), and `/mods disable assumption-tracker` turns it off.

# Assumption tracker rules

## What Claude is told (every session)

While you work, every time you make an assumption the user did not state — a requirement, a default value, a library or tool choice, a file location, a data shape, how to read ambiguous wording — call `mcp__assumption-tracker__log_assumption` with it in one short sentence, then keep working. Do not stop to ask. Log each assumption once, when you make it. Skip ones the user or the codebase already settled.

The user reviews them in a side panel. Their verdicts reach you as messages starting with `[assumption-tracker]`. When one is marked wrong, fix the work that depended on it right away, following the correction if one is given.

## Keys

| Where | Key | Does |
|---|---|---|
| Empty prompt | `0` | Open the panel (or type `/assumptions`) |
| Panel | `y` | Newest unreviewed assumption is right |
| Panel | `n` | Newest unreviewed assumption is wrong |
| Panel | `Tab` | Move between buttons and correction boxes |
| Correction box | `Enter` | Mark wrong and send the correction |
| Panel | `Esc` | Close |

## How verdicts reach Claude

- Claude mid-task: attached to the next tool result it reads.
- Claude writing its final message: it keeps working instead of stopping, to act on a wrong verdict.
- Claude idle: a wrong verdict starts a new turn. A right verdict waits and goes with the next message.

## Project rules (every session, per working directory)

A wrong verdict that has a correction is saved as a rule for the working directory. A wrong verdict without one makes no rule. Correcting the same assumption again replaces its rule, and marking it right removes the rule. While the project has rules, Claude's system prompt also gets:

```
# Project rules learned from corrected assumptions
In earlier work on this project the user corrected these assumptions. Follow each rule, and do not make the original assumption again.
- <correction> (not: "<assumption>")
```

The panel opens with `<n> assumptions · <n> wrong · <n> rules`, and lists the rules right under that line, above the assumptions, each with a `✗ Delete` button (reach it with `Tab`).
