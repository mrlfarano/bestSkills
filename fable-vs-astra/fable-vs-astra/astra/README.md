# GPT-6 Astra — Subscription Resource Pack

How to get good results from OpenAI's GPT-6 Astra through a **ChatGPT subscription**: the ChatGPT app (Chat and Work) and Codex signed in with ChatGPT. Researched 2026-09-11. Astra launched on 2026-09-03 and went GA on 2026-09-04, so plan limits and rollout details are still moving.

## What it is

- OpenAI's flagship model and the only GPT-6 model so far. It is the flagship successor to GPT-5.6 Sol.
- The rest of the lineup is GPT-5.6 **Sol** (complex, open-ended work), **Terra** (balanced all-rounder), and **Luna** (fast, cheap, repeatable tasks).
- Names by surface:
  - **ChatGPT Chat picker:** "**GPT-6 Pro**" ("powered by GPT-6 Astra")
  - **ChatGPT Work / desktop Power presets:** Astra Light / Medium / Extra High
  - **Codex:** `gpt-6-astra`
- Knowledge cutoff: 2026-04-30.

## Where you can use it (by plan)

**Evidence note:** Chat access and caps below are unverified help-center excerpts or secondary reporting, as recorded in [sources.md](sources.md). Work/Codex message counts are official estimates, not guaranteed limits. Re-check Chat access and billing in your account before buying a plan.

| Plan | Chat (GPT-6 Pro) | ChatGPT Work | Codex app / CLI / IDE | Codex **cloud** |
|---|---|---|---|---|
| Free / Go | No | No | Not confirmed | — |
| Plus ($20) | **No** | Yes | Yes | No (cloud uses GPT-5.6 Sol) |
| Pro $100 (5x) | Yes, 50 msgs/week* | Yes | Yes | No |
| Pro $200 (20x) | Yes, 200 msgs/week* | Yes | Yes | No |
| Business | Yes (Standard: 15 Pro msgs/month; Premium: 50/week)* | Yes | Yes | No |
| Enterprise / Edu | Admin must enable it (off by default, and doesn't turn on by itself after 2 weeks) | Admin | Admin | No |

\*Taken from help-center excerpts. Those pages couldn't be loaded directly, so re-check them in a browser. The Pro $100 weekly allowance is shared between GPT-6 Pro and GPT-5.6 Sol Pro. On Pro $200, hitting the limit drops you to GPT-5.6 Thinking at Medium.

**Work and Codex share one allowance.** OpenAI's estimate for Astra is **5–45 local messages per 5 hours on Plus**, 25–225 on Pro 5x, and 100–900 on Pro 20x. That's roughly half of what Sol gets, because Astra uses about 2.5x Sol's credits per token. Weekly limits can also apply. Check usage with `/status` or at chatgpt.com/codex/settings/usage.

## The six things that matter most

1. **It asks more questions and pauses more** than GPT-5.6 Sol. If you want it to carry work through, say so, using the "bias towards action" prompt in [prompt-snippets.md](prompt-snippets.md).
2. **It follows AGENTS.md, skills, and custom instructions more literally.** Any line like "ask before X" becomes a real approval gate. Audit those files, and state that the user's instructions take priority over skills.
3. **Codex defaults Astra to `low` reasoning effort.** Raise it deliberately for hard work (`/model`). The available levels are `low`, `medium`, `high`, `xhigh`, `max`, and `ultra`. `ultra` spreads the work across subagents.
4. **Its default style** is heavy Markdown, lists and tables, repeated stock phrases, and more tests than a small change needs. OpenAI publishes a fix prompt for each of these.
5. **It delegates to subagents less than you might want.** Tell it when to parallelize. In local Codex it delegates when you ask or when AGENTS.md or a skill requests it.
6. **Safety monitoring can pause a task.** In the Codex CLI and on mobile, a pause **ends the task**. Desktop and Work let you review what was flagged and resume.

## Files in this folder

For installation without project customization, start with [the ready-to-use setup](../START-HERE.md).

| File | Use it for |
|---|---|
| [prompting-guide.md](prompting-guide.md) | Astra's behavior profile and how to prompt it in Chat, Work, and Codex |
| [prompt-snippets.md](prompt-snippets.md) | OpenAI's official fix prompts, quoted verbatim, with where to paste each one |
| [chatgpt-app-setup.md](chatgpt-app-setup.md) | Picker, personality, custom instructions, memory, Projects, Work, Goal mode, making usage last |
| [codex-setup.md](codex-setup.md) | Sign-in, model and effort, `config.toml`, profiles, AGENTS.md discovery, skills, MCP, commands |
| [chat-instructions.txt](chat-instructions.txt) | Paste-ready ChatGPT custom instructions, with no placeholders |
| [templates/](templates/) | Files ready to copy: `AGENTS.md` (project), `AGENTS.unattended.md`, global `~/.codex/AGENTS.md`, ChatGPT custom instructions, `config.toml`, a profile, and an instruction-audit skill |
| [sources.md](sources.md) | Every source, with a confidence label |

## Which surface to use for what

- **Chat (GPT-6 Pro):** hard questions, analysis, or drafting where you want an answer rather than a finished file. The weekly caps are tight, so use Sol or Terra for everyday chat.
- **ChatGPT Work:** finished deliverables such as decks, briefs, spreadsheets, research, or scheduled updates, pulling from connected tools (plugins).
- **Codex CLI / IDE / desktop:** coding. Astra is worth it for hard end-to-end work. For routine edits, use Terra or Luna to save allowance.
- **Codex cloud:** Astra isn't offered there; it runs GPT-5.6 Sol.

See [the comparison](../docs/COMPARISON.md) for when to use Claude Fable 5.1 instead.
