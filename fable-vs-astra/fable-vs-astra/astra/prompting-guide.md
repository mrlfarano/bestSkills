# Prompting GPT-6 Astra

This guide combines OpenAI's official "Prompting best practices" section for GPT-6 Astra with its ChatGPT Work and Codex prompting docs. It is written for subscription use. The exact fix prompts are in [prompt-snippets.md](prompt-snippets.md).

## 1. Astra's behavior profile

These points are from OpenAI's model guide, lightly condensed:

- **Initiative.** Astra is built to collaborate, so it asks a question whenever more input could materially change the result. The downside is that it can stop in places where you expected it to make a reasonable assumption and keep going. It also tends to ask *non-blocking* questions while it works.
- **Instruction following.** Astra follows instructions better than earlier models, and it is also **more sensitive to instructions in skills and files such as AGENTS.md**. OpenAI "strongly recommends" auditing those files. Unclear or conflicting guidance in them can make Astra pause and stop work early.
- **Writing style.** Astra defaults to detailed, formatted responses with lists, tables, and Markdown, and it "may use recurring phrases across sessions."
- **Delegation.** It may use subagents less often than you want.
- **Testing.** On coding tasks it tests thoroughly before calling the work done, which for small changes can mean broader tests than needed.
- **Long tasks.** It stays coherent over long tasks better than GPT-5.6 Sol. It picks up new requirements, changes course when asked, and answers side questions without losing the main thread.

In short, Astra is capable and literal, and by default it is a little cautious and wordy. Most tuning comes down to saying how much autonomy you want, cleaning up conflicting instruction files, and stating the style you want.

## 2. Prompt structure: Goal, Context, Output, Boundaries

OpenAI's ChatGPT and Codex prompting docs use four parts:

| Part | What to write |
|---|---|
| **Goal** | The outcome you want and who it's for |
| **Context** | Sources, files, connected tools (`@Google Drive`, `@Slack`), and relevant facts |
| **Output** | The format, length, audience, and what the result should lead with |
| **Boundaries** | The one or two constraints that matter most: what must not change, and what it must not send or publish |

> "Focus on the one or two boundaries that matter most. You don't need to control every step ChatGPT takes."

Here is OpenAI's example for ChatGPT Work:

```text
Prepare a one-page project status update for Monday's leadership meeting. Use
the latest project plan in Drive and relevant decisions and updates from the
project's Slack channel.

Lead with the decisions leadership needs to make and the next steps. Summarize
progress, risks, owners, and due dates. Keep approved dates and budget figures
unchanged. Flag any conflicting or missing information, and don't send or
publish anything.

Before you finish, check that every next step has an owner and due date.
```

Notice the last line. It gives Astra a **check it can run on its own output**. Astra does better when it can verify its own work than when you spell out every step.

**Vague vs. specific.** OpenAI's example of a weak request is "Make me a presentation about our customer research." The better version names the inputs, the number of slides, the audience, what to focus on, how to handle evidence, and that the result should be a draft for your review:

```text
Review the attached interview notes and survey results. Create an eight-slide presentation for the product leadership meeting. Focus on the three most common customer problems, include supporting evidence, separate findings from recommendations, and flag any claims that are not well supported. Use @Google Drive for the source docs. Return a draft for my review before treating it as final.
```

## 3. Long-running work: write a goal Astra can check

For multi-hour work, use `/goal` in the desktop app, CLI, or IDE. Write the goal with three things:

1. **Outcome:** what "done" looks like
2. **Constraints:** what must stay true
3. **Verification:** how Astra can prove it's done

```text
Migrate this codebase from JavaScript to TypeScript. Preserve existing behavior,
compile in strict mode without explicit `any` types, and make the full test suite pass.
```

If you're not sure what the outcome should be yet, run `/plan` first.

**Steering while it works.** In the Codex CLI, press **Enter** to steer the current turn or **Tab** to queue a message for the next turn. Astra treats a new message as steering the active task, not replacing it.

## 4. Autonomy: pick a level and state it

Astra's default of asking questions suits pair work but gets in the way of delegated work. Decide which of these you want:

| You want | Put this in custom instructions, project instructions, or AGENTS.md |
|---|---|
| Collaborative, checks in often | Nothing. This is the default |
| Carries the task to completion | The **bias towards action** and **"can you…" means do it** snippets |
| Asks only at the end, for real decisions | Add the **approval after a reviewable result** snippet |

Codex already includes much of this. Its built-in Astra system prompt tells the model to use judgment "like a competent colleague," to continue once authorization is evident, and to explain *where* any confirmation requirement came from (a SKILL.md, AGENTS.md, memory, or an auto-review block). **In Codex, you usually don't need to restate autonomy rules.** Instead, remove the files that are causing the pauses.

## 5. Clean up your instruction files

This is the single most useful thing to do for Astra, because it takes instruction files literally.

- **Look for "ask before…" or "confirm before…" lines.** Keep a line only if you really want that pause. OpenAI's own sample AGENTS.md includes "Ask for confirmation before adding new production dependencies". Astra will follow that literally.
- **Remove contradictions** between the global `~/.codex/AGENTS.md`, the repo AGENTS.md, nested files, and skills. Files closer to the working directory appear later and win, but Astra may still stop to reconcile a conflict instead of resolving it.
- **Make priority explicit.** Add: "The user's instructions take precedence over guidelines provided in a skill…"
- **When it pauses unexpectedly,** add the transparency prompt that makes Astra quote the exact file and instruction that caused the pause. Then fix that file.
- **Keep files short.** AGENTS.md counts against context and usage on every run. Codex caps the combined chain at 32 KiB by default.
- **Don't repeat what Codex already says.** The built-in Astra prompt covers autonomy, prose style, PR descriptions, `rg` usage, test calibration, and compaction behavior. Use AGENTS.md for **project facts**: commands, conventions, boundaries, and where things live.
- **Replace GPT-5-era "require thorough testing" lines.** Astra already over-tests. Use the testing calibration snippet instead.

The [instruction-audit skill template](templates/.agents/skills/instruction-audit/SKILL.md) automates this check.

## 6. Writing style

If you want prose instead of bullet walls, **say so specifically**. According to practitioner reports, "make it shorter" alone often isn't enough. Say how the response should open, how much each paragraph should cover, when lists are appropriate, and which verbal tics to avoid. OpenAI provides three blocks for this:

1. **Prose default:** paragraphs that each develop one idea, lists only when content is truly parallel, the main point stated early
2. **Technical communication:** plain language, detail pitched to the reader's background
3. **Stock phrases:** a list of phrases to avoid ("delve," "leverage," "Bottom Line:", "This isn't about X. It's about Y.", "X, not Y" framing, invented compound labels)

In the ChatGPT app you can also set **personality** (Friendly, Pragmatic, or None in desktop and Codex) and a **base style and tone** preset on web. Personality changes how it communicates, not what it can do.

## 7. Subagents and parallel work

- In local Codex, Astra delegates **when you ask** or when AGENTS.md or a skill tells it to. `ultra` effort turns on proactive delegation.
- To encourage it, add the delegation snippet, or name the work: "Split this into independent tracks (API, UI, migration) and run them in parallel subagents."
- **Watch your allowance.** Subagents inherit the parent's model and effort unless you set others. With Astra's credit rate, point subagents at `gpt-5.6-terra` in `config.toml` ([codex-setup.md](codex-setup.md)).
- If messages between agents come out garbled (missing spaces), add the legibility snippet.

## 8. Reasoning effort

OpenAI says: *"Use the lowest reasoning effort that produces the result you need."*

| Level | Name in the app | Use for |
|---|---|---|
| `low` | Light | Quick, well-scoped tasks. **This is Codex's default for Astra** |
| `medium` | Medium | Tasks that need some planning |
| `high` | High | Hard multi-step work, several sources, or tradeoffs. A practitioner's default for typical coding |
| `xhigh` | Extra High | Hard architecture decisions and difficult debugging loops |
| `max` | Max | The hardest single problems, when depth matters more than speed or usage. May need enabling in settings |
| `ultra` | Ultra | Work that splits into meaningful parallel parts (subagents). Enable under Settings > Configuration |

Higher effort uses more of your allowance. Most tasks don't need Max or Ultra.

## 9. Things OpenAI doesn't specify for Astra

- **XML tags.** There's no Astra-specific advice. OpenAI's general guide says Markdown headings plus XML tags work well for separating reference material from instructions. The suggested layout is Identity, then Instructions, then Examples, then Context, with context near the end.
- **Chain-of-thought prompts.** OpenAI's reasoning-model guidance says to avoid "think step by step" prompts, since reasoning is built in.
- **Examples.** Try zero-shot first and add examples only if needed.
- **Progress updates.** Codex's built-in prompt already sends commentary updates at least every 60 seconds. You don't need to ask for them.
- **Ignore stale advice.** One general OpenAI page says "require thorough testing" for `gpt-6-astra`. That text is carried over from the GPT-5 era and contradicts the Astra guide. Follow the Astra guide.

## 10. Troubleshooting

| Symptom | Fix |
|---|---|
| It stops to ask "Shall I…?" or proposes a plan instead of doing the work | Bias-towards-action and "can you…" snippets. Check AGENTS.md and skills for "ask before" lines |
| Pauses and you can't tell why | Transparency snippet (quote the file and instruction that caused it) |
| Bullet walls, headers, "Bottom line:" | Prose-default and stock-phrase snippets, or personality set to Pragmatic |
| 12 tests for a one-line fix | Testing calibration snippet |
| Does everything sequentially | Delegation snippet, or ask for parallel subagents explicitly |
| Burns through your 5-hour allowance | Use Terra or Luna for routine work, lower effort, a smaller AGENTS.md, fewer MCP servers, subagents on Terra |
| Task ended with a safety pause (CLI) | Re-run from desktop or Work if you need to see the findings and resume. Rephrase ambiguous security-adjacent requests |
| Can't find Astra in the picker | Check surface and plan eligibility; Plus exclusion from Chat is unverified here. Update Codex to ≥ 0.153. Enterprise admins must enable it |
