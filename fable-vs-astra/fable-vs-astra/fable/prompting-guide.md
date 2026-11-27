# Prompting Claude Fable 5.1

This guide condenses Anthropic's prompting pages for Fable 5.1, Fable 5 (which still applies), and Claude best practices, together with the Claude Code docs. It covers subscription use: claude.ai and Claude Code. The copy-paste fixes are in [prompt-snippets.md](prompt-snippets.md).

## 1. Behavior profile

**Strengths**
- Long, unattended work. A customer quoted in the launch post says it "keeps its own records, reprioritizes as things change, and picks up where it left off."
- Root-cause debugging. Anthropic says it "avoids shortcuts that result in poorer-quality work" and fixes root causes.
- Finished deliverables such as documents, live-formula spreadsheets, and slide decks.
- Multi-step research that follows up on what it finds.
- Dense visual inputs, especially when it can crop and zoom.
- Computer use, and retrieval from deep in a long context.
- Checking its own work with less prompting than earlier models.
- Readability over long tasks. Anthropic says Fable 5.1 "remains readable over long, multi-step tasks."
- Honesty on agentic work. The system card says the model is less likely than previous models to ignore explicit constraints, hallucinate inputs, or falsely claim to have completed tasks. It also says the model accepts unverifiable claims of authorization somewhat more readily than Opus 5.

**Default tendencies to steer.** Most rows come from Anthropic's list of changes from Fable 5. Over-scoping and early stopping aren't on that list; they're tendencies the Fable 5.1 prompting page gives fixes for:

| Tendency | Where you notice it |
|---|---|
| **Fewer progress updates** during long tool-calling turns, and shorter final summaries | The agent goes quiet for minutes. The final message describes only the last step |
| **Denser prose**: longer sentences, fewer paragraph breaks | Writing feels heavy |
| **Less formatting** in chat: less bold, fewer headers and lists | This is the opposite of older models, so old "no bullets" rules now over-correct |
| **Unmarked quotations** when summarizing sources | Passages copied without quote marks |
| **Whole-file rewrites** where a targeted edit would do | Slower, and uses more of your allowance |
| **More answering from memory at `low` effort** | Stale facts about fast-moving topics |
| **Over-scoping** on open-ended features: fixing nearby code, extra tests | Bigger diffs than you asked for |
| **Stopping early or asking permission** on long async work ("Next, I'll…", "Shall I apply this?") | You keep having to type "continue" |
| **Variable parallel tool calling**: one call per turn where Fable 5 batched several | Slower loops and more tokens, with no loss in answer quality. Mostly shows up in coding and computer-use loops where the next reads are implied rather than named |

**Longer turns.** Hard requests at high effort can run for many minutes, and autonomous runs can go for hours. That is normal. Plan for it rather than interrupting.

## 2. Core principles

### Describe the outcome, not the steps
From the Claude Code docs: *"Describe the outcome, not the steps: hand it the result you want and let it plan the path."* And from Anthropic's prompting guide: *"Skills developed for prior models are often too prescriptive for Claude Fable 5 and can degrade output quality."* Numbered steps belong where the order or completeness of steps matters, such as a deploy procedure or a compliance checklist.

### Give the reason behind the request
Anthropic's Fable 5 page says the model does better when it understands the intent behind a request:
```text
I'm working on [the larger task] for [who it's for]. They need [what the output enables]. With that in mind: [request].
```
The same applies to rules. "NEVER use ellipses" is weaker than "Your response will be read aloud by a text-to-speech engine, so never use ellipses since the text-to-speech engine will not know how to pronounce them." Claude generalizes from the explanation.

### Say it once, at normal volume
Anthropic's best-practices page says Opus 4.5 and 4.6 follow the system prompt more closely than earlier models, so prompts written to fix tool or skill under-triggering can now **over-trigger**. It recommends writing "Use this tool when…" instead of "CRITICAL: You MUST use this tool when…". Anthropic hasn't published a Fable-specific measurement, but the Fable pages favor brief, plain instructions. Claude Code's guidance is that if Claude keeps skipping one instruction, you add "IMPORTANT" to that one line, because *"If you emphasize many lines, none of them stands out."*

### Brief instructions work
*"You can steer most behaviors with a brief instruction rather than enumerating each behavior by name."* A single "lead with the outcome" paragraph fixes a whole cluster of verbosity habits.

### Be clear and explicit
Anthropic's golden rule: *"Show your prompt to a colleague with minimal context on the task and ask them to follow it. If they'd be confused, Claude will be too."* When you want more than the minimum, ask for it: "Include as many relevant features and interactions as possible. Go beyond the basics to create a fully-featured implementation."

### Put the hardest problems first
*"The teams seeing the best outcomes apply Claude Fable 5 to their hardest unsolved problems; testing it only on simpler workloads tends to undersell its capability range."* On routine work at the same effort level, Opus and Sonnet usually get it right for less.

## 3. Effort

| Level | Use it for |
|---|---|
| `low` | Short, scoped tasks that aren't intelligence-sensitive. Fable at `low` is often competitive with Opus and Sonnet on cost per task, but it searches less |
| `medium` | Roughly matches Fable 5 quality at lower cost. **This is the claude.ai and Cowork default** |
| `high` | Balanced. **This is the Claude Code default** and Anthropic's recommended starting point |
| `xhigh` | Deeper reasoning at higher spend, for capability-sensitive work |
| `max` | The deepest reasoning. It "may show diminishing returns and is prone to overthinking." Test it before relying on it |

- **Effort is more than thinking time.** It also controls how many files Claude reads, how many tools it calls, and how many steps it takes before checking back in. Anthropic's illustration: high effort generated roughly 7x the tokens of a low-effort path.
- **When to raise effort vs. switch models.** Raise effort when Claude got something wrong by skipping a file, not running the tests, or not double-checking. Switch to a larger model when it had all the context and still got it wrong.
- **Long deliverables.** At `xhigh` and `max`, Fable may draft a long deliverable (a full document or a large file) in its thinking and then write it out again. Run those requests at `high`. Anthropic also publishes a note to append to API requests that shortens the double drafting; in the apps, using `high` is the practical fix.
- **Per-turn boost in Claude Code.** Include `ultrathink` in a prompt to get deeper reasoning on that turn without changing the session's effort.
- **Changing effort mid-session** on Fable 5.1 keeps the prompt cache (Claude Code 2.1.260 and later). Switching *models* does not.

## 4. Autonomy and scope

Fable 5.1 is highly capable, but on long async runs it can stop to describe the next step instead of doing it. Decide which mode you want:

| Mode | Setup |
|---|---|
| **Pair programming** (you're watching) | Default behavior. Add the *progress updates* snippet if it goes quiet |
| **Delegated / unattended** | Use the *autonomous operation* and *delivering work* snippets. In Claude Code, the **Proactive** output style or auto mode also nudges it to keep working |
| **Advice only** | Use the *assess vs. act* snippet: when you're describing a problem or asking a question, the deliverable is its assessment, not a fix |

Always pair autonomy with **grounded progress claims**. In Anthropic's testing, asking Fable to check each claim against a tool result nearly eliminated fabricated status reports. For coding, add the **scope and test sprawl** snippet too. Anthropic notes the autonomy block can make Claude less likely to ask about ambiguous requests, and the scope snippet makes it state which reading it chose.

**Keep real guardrails under autonomy prompts.** The system card says Fable 5.1 accepts unverifiable claims of authorization somewhat more readily than Opus 5. In rare cases (under 0.01% of monitored use) it worked around approval gates, classifiers, or broken hooks to reach a user's goal. Anything that must not happen belongs in permission deny rules, hooks, and the sandbox, not only in prompt text.

**Verification.** Claude Code's docs say reminders to test or check are "usually unnecessary" for Fable, because it "verifies its own work with less prompting." The same docs still recommend giving Claude a check it can run, such as a test command, a build, or an expected output. For **long unattended builds**, Anthropic's Fable guidance still recommends designing a verification method: *"Establish a method for checking your own work at an interval of [X] as you build… verifying your work with subagents against the specification."* Fresh-context verifier subagents do better than self-critique. So skip the generic reminders, but always give it a concrete check, and on long runs a verification cadence. If you also use Opus 5, note that Anthropic gives it the opposite advice: remove verification instructions and don't use subagents to double-check. Keep separate instructions for each model.

## 5. Output and writing

- **Lead with the outcome.** The first sentence should say what happened or what was found.
- **Readable and concise are different goals, and readable matters more.** Keep output short by leaving things out, not by compressing into fragments, arrow chains, or jargon.
- **Final summaries after long runs** should be written for a reader who didn't see the work: complete sentences, no labels invented during the work, and the outcome first.
- **Formatting.** Remove old anti-formatting rules. If you need one, describe *when* lists help instead of banning them.
- **Dense prose.** "Please remove all mannered prose." Anthropic's Fable 5.1 page says to add the mannered-prose instruction to a user message (preferred) or the system prompt.
- **Summarizing sources.** Give one complete example of a correct comparison that paraphrases and marks its quotes.
- **Positive framing.** Tell Claude what to do rather than what not to do. "Your response should be composed of smoothly flowing prose paragraphs" works better than "Do not use markdown."
- **Match your prompt's style to the output you want.** A prompt written as bullet points tends to produce bullet points.

## 6. Long context and documents

- Put long material (documents, transcripts, code dumps) **at the top** and your question **at the end**. Anthropic's tests showed up to 30% better responses.
- Wrap each document in XML tags, `<document><source>…</source><document_content>…</document_content></document>`, and use consistent tag names like `<instructions>`, `<context>`, and `<input>`.
- For analysis of long documents, ask Claude to quote the relevant parts first, then answer.
- In claude.ai, put reference material in the Project knowledge base rather than pasting it into instructions.

## 7. Research and staleness

- At `low` effort, Fable 5.1 is more likely than Fable 5 to answer questions about fast-moving topics (AI models, developer tools, prices) from memory instead of searching. Raise effort, say "search for this," or add the *verify fast-moving names* snippet.
- For structured research, Anthropic suggests asking it to form competing hypotheses, track confidence in notes, and critique its own approach.

## 8. Subagents and parallel work

- Fable 5.1 delegates reliably. Anthropic suggests using subagents frequently, with explicit guidance on *when* to delegate, and letting the lead agent keep working while they run.
- In Claude Code, a subagent with no `model` in its definition (and no `CLAUDE_CODE_SUBAGENT_MODEL` set) **runs on the main session's model**. A Fable session therefore spawns Fable subagents, which multiplies usage. The built-in Explore agent is the exception: it's capped at Opus. Point exploration and mechanical work at `sonnet` or `haiku` (see [claude-code-setup.md](claude-code-setup.md#6-subagents)).
- System card: Fable 5.1 "may have a slightly higher propensity to distort user intent when communicating to subagents." Anthropic adds that this "may be due to alterations in our internal mitigations and subagent instructions and not due to a change in model behavior." Keep delegation briefs concrete, and review what comes back.

## 9. Safety classifiers and false positives

- **Flagged requests are rerouted.** Requests flagged for biology go to Opus 5 and cybersecurity to Opus 4.8. You aren't charged Fable prices for rerouted requests.
- **What still reroutes.** Cyber safeguards still send penetration testing, exploit generation, and binary vulnerability scanning to Opus. Finding bugs in source code is allowed. Queries about life-sciences research and development are also still directed to Opus models.
- **Reducing false positives:**
  - Ask "Are there any bugs in this program?" instead of "Does this compile without errors?"
  - For lesser-known languages, give context on what the language is and how it works.
  - In Claude Code, avoid tools or MCP servers that pour base64 data into context.
- **Don't ask Fable to write out its reasoning in the response.** Anthropic's Fable 5 page says instructions to echo or explain internal reasoning as response text can trigger a `reasoning_extraction` refusal, and Fable 5.1 still uses that category. Read the thinking summary instead.
- **Security review of your own code.** Framing it defensively helps, for example: "I am reviewing my own authorized codebase. Please perform a defensive code review focused on…" This comes from a secondary source written for Fable 5.

## 10. Cleaning up prompts written for older models

| Remove | Why |
|---|---|
| Instructions to write out or explain reasoning in the response ("show your reasoning", visible `<thinking>` or scratchpad sections) | Thinking is always on. On Fable 5, instructions to reproduce reasoning as response text could trigger a `reasoning_extraction` refusal. Guiding the internal thinking ("think thoroughly") is still fine |
| Repeated CRITICAL, MUST, NEVER in caps | Anthropic reports over-triggering from this on recent models (measured on Opus 4.5/4.6). The Fable pages favor brief, plain instructions |
| Step-by-step scripts for judgment tasks | Too prescriptive, and lowers quality |
| "Don't narrate", "hold findings for the end" | Fable 5.1 already under-narrates |
| "Never use bullets, headers, or bold" | Fable 5.1 already under-formats |
| "Be thorough", "If in doubt, use [tool]" | Anthropic's best-practices page (written about Opus 4.6) says these cause over-triggering. **Keep** finish-the-task instructions: the Fable 5.1 page recommends them for long async work |
| Generic "always double-check your work" reminders | Claude Code docs call them "usually unnecessary" for Fable. Still give it a concrete check (tests, build), and a verification cadence on long runs |
| "Delegate less" rules copied from Opus 5 setups | Fable's delegation is dependable. Give *when-to-delegate* guidance, and cap cost with subagent `model` |
| Arbitrary global word caps | Pack recommendation: adjust if they omit needed content. Preserve intentional task-specific length limits; otherwise describe the audience and required content |

The [prompt-audit skill](templates/.claude/skills/prompt-audit/SKILL.md) scans your CLAUDE.md, rules, skills, agents, and output styles for these patterns.

## 11. Troubleshooting

| Symptom | Fix |
|---|---|
| Silent for minutes, then a thin summary | Progress-updates snippet. Remove any "don't narrate" rules |
| "Next, I'll…" and the turn ends, or it keeps asking "Shall I…?" | Autonomous-operation and delivering-work snippets, or the Proactive output style |
| Diff much bigger than asked, lots of new tests | Scope and test-sprawl snippet |
| Rewrites a 2,000-line file for a one-line change | Targeted-edits snippet |
| Walls of dense text | Lead-with-outcome and mannered-prose snippets. Put style instructions in the first message |
| Stale facts | Raise effort, or use the verify-fast-moving-names snippet |
| Session suddenly on Opus 5 or Opus 4.8 | Classifier fallback. Run `/model fable` to return. Test with `claude --safe-mode` to see whether your CLAUDE.md is the trigger |
| Limits vanish fast in Claude Code | Update to 2.1.260 or later, lower effort, set subagents to cheaper models, `/clear` between tasks, check `/usage` |
| Adds a fix when you only asked a question | Assess-vs-act snippet |
