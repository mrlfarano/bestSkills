# Claude Fable 5.1: Subscription Resource Pack

How to get good results from Anthropic's Claude Fable 5.1 on a **Claude subscription**. That covers claude.ai, the desktop and mobile apps, Cowork, and Claude Code signed in with your plan. Researched 2026-09-11; Fable 5.1 launched on 2026-09-01.

## What it is

- Anthropic's most capable generally available model. Anthropic describes it as "best for ambitious, long-running, asynchronous work."
- It succeeds Fable 5 in the same tier. The rest of the lineup is **Opus 5** (the everyday expert) and **Sonnet 5** (the fast generalist).
- **Claude Mythos 5.1** is the same model with different safeguards, available by invitation only.
- 1M-token context in Claude Code, thinking always on, knowledge cutoff June 2026.
- Anthropic's own analogy: *"Fable is a specialist who's seen problems almost no one else has, Opus is the expert, and Sonnet is a really good generalist."*

## Access by plan

| Plan | Fable 5.1 access |
|---|---|
| Free | No |
| **Pro** | **Not included in plan limits.** Runs only on **usage credits**, billed at API rates ($10 input / $50 output per MTok) |
| **Max 5x / 20x** | Included, but at most **50% of your weekly limit** can go to Fable models. After that, use usage credits or switch models |
| Team | Help Center: premium seats work like Max, standard seats like Pro. The pricing page says "No" for Team. **Unresolved; check your workspace** |
| Enterprise | Premium seats work like Max, standard seats like Pro |

- Chat, the apps, Cowork, and Claude Code all draw from **one shared pool**: a rolling 5-hour window plus a weekly limit.
- Fable uses limits faster than other models. Anthropic hasn't published how much faster.
- Fable requires 30-day data retention.

## The seven things that matter most

1. **Default effort differs by surface.** It's **High** in Claude Code and **Medium** on claude.ai and Cowork. Anthropic says Medium roughly matches Fable 5 at lower cost, and Low is often competitive with Opus and Sonnet. Lower effort makes your allowance last much longer.
2. **Describe the outcome, not the steps.** Prompts and skills written for older models are often too prescriptive and *reduce* Fable's output quality.
3. **Speak normally.** "CRITICAL: You MUST…" makes current models over-apply a rule. Say it plainly and give the reason.
4. **Fable 5.1 goes quiet** during long tool runs, **under-formats**, writes **dense prose**, sometimes **rewrites whole files**, and on open-ended tasks can **over-scope and add too many tests**. Each has a tested one-paragraph fix in [prompt-snippets.md](prompt-snippets.md).
5. **At Low effort it answers from memory more** and searches less. For anything current, raise effort or ask it to search.
6. **Safety classifiers can reroute you.** In Claude Code, biology-flagged requests move the session to Opus 5 and cyber-flagged ones to Opus 4.8, and it **stays switched until you run `/model`**. Your repo's CLAUDE.md or git status can trigger this on the very first request.
7. **Update Claude Code to 2.1.260 or later.** Fable 5.1 needs 2.1.257, and 2.1.260 fixed a caching bug that re-sent context uncached on every tool-call turn, which quietly burned through limits.

## Files in this folder

For installation without project customization, start with [the ready-to-use setup](../START-HERE.md).

| File | Use it for |
|---|---|
| [prompting-guide.md](prompting-guide.md) | Fable 5.1's behavior profile and how to prompt it |
| [prompt-snippets.md](prompt-snippets.md) | Anthropic's tested fix prompts, and where to put each one (CLAUDE.md, output style, project instructions, or a message) |
| [claude-code-setup.md](claude-code-setup.md) | Model and effort selection, usage efficiency, CLAUDE.md, rules, subagents, skills, hooks, permissions, fallback |
| [claude-app-setup.md](claude-app-setup.md) | claude.ai: effort picker, instructions, Projects, styles, skills, memory, research |
| [chat-instructions.txt](chat-instructions.txt) | Paste-ready Claude account or project instructions, with no placeholders |
| [templates/](templates/) | Files ready to copy: project `CLAUDE.md`, `CLAUDE.unattended.md`, global `~/.claude/CLAUDE.md`, claude.ai instructions, `.claude/settings.json`, subagents, an output style, a prompt-audit skill, and a protected-paths hook |
| [sources.md](sources.md) | Every source, with a confidence label |

## Which model to reach for

- **Sonnet 5:** everyday coding and chat. On Pro it's the default model.
- **Opus 5:** complex multi-hour coding, refactors, vision, computer use. On Max it's the default model.
- **Fable 5.1:** the hardest problems. Root-cause investigations, outage debugging, architecture decisions, multi-step research carried through to a finished document, long unattended runs, and work that Opus has already failed at.

Anthropic's own guidance: *"When Claude gets something wrong, your first instinct shouldn't be to adjust a knob, but to examine the context you have provided."* If Claude had all the context and still got it wrong, move up a model. If it skipped a file or didn't run the tests, raise effort instead.

See [the comparison](../docs/COMPARISON.md) for when to use GPT-6 Astra instead.
