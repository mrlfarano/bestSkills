# Claude Fable 5.1 vs GPT-6 Astra (subscription use)

This page compares the two models as you'd actually use them on subscriptions: in Claude Code and claude.ai, and in Codex and ChatGPT. Researched 2026-09-11. Both models are less than two weeks old, so plan limits and rollouts are still changing.

Evidence labels: **official guidance** describes vendor documentation; **pack recommendation** is editorial advice; **secondary report** has not been checked against the original measurement; **unverified** marks an unresolved claim. Access methods and source links are recorded in the [Fable sources](../fable/sources.md) and [Astra sources](../astra/sources.md). This pack has no controlled head-to-head results of its own.

## At a glance

| | Claude Fable 5.1 | GPT-6 Astra |
|---|---|---|
| Released | 2026-09-01 | 2026-09-03 (preview), 2026-09-04 (GA) |
| Knowledge cutoff | June 2026 | 2026-04-30 |
| Next tier down | Opus 5, Sonnet 5 | GPT-5.6 Sol, Terra, Luna |
| **Entry plan ($20)** | **Pro: not in plan limits.** Usage credits only, billed at API rates | **Plus: not in Chat** (unverified; secondary reporting), but included in **Work and Codex** (official estimate: about 5–45 messages per 5 hours) |
| **~$100 plan** | Max 5x: up to 50% of weekly limits | Pro $100: Chat 50/week (unverified; help-center excerpt), plus estimated 25–225 per 5 hours in Work and Codex |
| **~$200 plan** | Max 20x: up to 50% of weekly limits | Pro $200: Chat 200/week (unverified; help-center excerpt), plus estimated 100–900 per 5 hours in Work and Codex |
| Agent tool | Claude Code (terminal, IDE, desktop) | Codex (CLI, IDE, desktop). **Not available in Codex cloud** |
| Instruction file | `CLAUDE.md` (plus `.claude/rules/`) | `AGENTS.md` (plus `AGENTS.override.md`) |
| Context in the agent tool | 1M | 272K by default, 872K max |
| Default effort | High in Claude Code, Medium in claude.ai and Cowork | `low` in Codex |
| Effort levels | low, medium, high, xhigh, max | low, medium, high, xhigh, max, ultra |
| Thinking | Always on | Always on (`none` isn't supported) |
| When safety systems trigger | Request is **rerouted** to Opus 5 (biology) or Opus 4.8 (cyber), and the session stays there until `/model` | Task is **paused** for review in desktop and Work, and **ended** in the CLI and mobile |

## Their defaults often point in opposite directions

This matters most if you use both models, because a fix that helps one can hurt the other.

These are reported tendencies, not guarantees. Model behavior and harness instructions are different layers: for example, a Codex update cadence is a client instruction, not an intrinsic Astra property. Sources: [Fable prompting](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-1), [Astra prompting](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6-astra).

| Behavior | Fable 5.1 | GPT-6 Astra |
|---|---|---|
| **Formatting** | Under-formats: less bold, fewer lists and headers | Over-formats: lists, tables, heavy Markdown |
| **Narration during work** | Goes quiet during long tool runs | Codex's built-in prompt gives an update at least every 60 seconds |
| **Prose** | Dense, and can drift into mannered writing | Stock phrases and "slop" words, repeated across sessions |
| **Questions and pauses** | On long async runs, stops at "Next, I'll…" or asks "Shall I…?" | Asks clarifying questions more than earlier models, and pauses on unclear instruction files |
| **Instruction files** | Follows closely. Shouted rules over-trigger | Follows more literally. Each "ask before…" becomes a real pause |
| **Tests** | Over-scopes on open-ended features and commits extra tests | Tests more broadly than small changes need |
| **Delegation** | Delegates readily and reliably | Delegates less than you might want |
| **Edits** | Sometimes rewrites whole files | No equivalent issue reported |
| **Staleness** | Answers from memory more at low effort | No specific guidance from OpenAI |

## Instructions that don't transfer between them

| Instruction | On Fable 5.1 | On GPT-6 Astra |
|---|---|---|
| "Use paragraphs; lists only when parallel" | Unnecessary, since it already does this | **Helpful** (OpenAI's own fix) |
| "Never use bullets or headers" | **Harmful**: strips structure you need | Workable, though OpenAI recommends the positive version |
| "Don't narrate / hold findings for the end" | **Harmful**: it's already quiet | Mostly redundant in Codex |
| "Delegate independent work to subagents" | Fine, but set a cheaper subagent `model` first | **Helpful**, since it under-delegates |
| "Always verify / test thoroughly" | Unnecessary as a generic reminder. Design real checks for long runs instead | **Harmful**: it already over-tests. Use calibrated testing wording |
| "Ask before adding dependencies" | An approval requirement to respect; do not assume it is optional | An approval requirement to respect; literal instructions can cause pauses |
| "Bias towards action / 'can you' means do it" | Use Anthropic's *autonomous operation* block instead | **Helpful** (OpenAI's own wording) |
| "Think step by step" | Remove it, since it can trigger a reasoning-extraction refusal | Remove it, since reasoning is built in |

## Instructions that work on both

- **Describe the outcome, the constraints, and how to check the result**, not the steps. OpenAI calls its version Goal / Context / Output / Boundaries. Anthropic says "describe the outcome, not the steps".
- **Give the reason for each rule**, and prefer plain wording over repeated emphasis. Some official examples do use MUST or IMPORTANT; the concern is overuse and over-triggering, not a universal ban.
- **Lead with the outcome** in reports and summaries.
- **Keep scope tight.** Report nearby issues instead of fixing them, and implement the most direct reading of an ambiguous task.
- **Keep instruction files short and free of contradictions.** Put project facts in them and leave out generic advice.
- **Let each vendor's harness do its job.** Claude Code and Codex already manage caching, compaction, and much of the progress narration.

## Benchmarks (read with caution)

**Secondary reports:** all numbers below are reproduced from the research sources listed in the table, not independently rerun or verified against primary benchmark records. The original model snapshots, effort, harness, tool access, and index versions may differ. Treat these as reported observations, not a ranking established by this pack.

| Benchmark | Fable 5.1 | Astra | Reported by |
|---|---|---|---|
| Terminal-Bench 4.0 | 55.8% | 57.7% | OpenAI, via DataCamp |
| DeepSWE v1.1 | 67.4% | 74.1% | OpenAI, via DataCamp |
| FrontierMath Tier 4 v2 | 87.8% | 97.6% | OpenAI, via DataCamp |
| AutomationBench | 31.4% | 41.4% | OpenAI, via DataCamp |
| Humanity's Last Exam (with tools) | 65.0% | 57.2% | Artificial Analysis, via DataCamp |
| AA Coding Agent Index | 70 | 67 | Artificial Analysis (secondary summary) |
| AA Intelligence Index | 66 | 61 | Artificial Analysis, as quoted Sept 3. The live v4.3 page showed both at 53 |

- The selected vendor-reported rows above favor Astra; they do not establish a general winner across workloads.
- Older quoted independent indexes favor Fable, but the intelligence-index versions conflict and the noted live version ties. No stable overall ranking follows from this table.
- Secondary summaries attribute lower output-token use (about 27K vs. 78K) and lower per-task API cost to Astra. The measurement settings were not verified here; this does not establish subscription allowance consumption.
- Practitioner reports give Fable an edge in code review, but this is secondary and unconfirmed.
- No benchmark here measures what you get on a subscription plan.

## Which to use when (subscription view)

**Pack recommendations:** starting hypotheses based on vendor positioning and reported results, not tested head-to-head conclusions. Use the [evaluation worksheet](EVALUATION.md) before committing a workflow or subscription budget. Model effort should be compared within each model; identical level names do not imply identical compute.

| Situation | Lean toward | Why |
|---|---|---|
| You're on a $20 plan and want the top model for coding | **Astra in Codex** (Plus) | Included in Plus. Fable on Pro costs usage credits |
| Long unattended runs (hours) on a big codebase | Try **Fable 5.1**, compare with Astra | Anthropic positions Fable for this; context capacity and delegation alone do not establish better task completion |
| Root-cause debugging, architecture decisions, work Opus or Sol already failed at | Try **Fable 5.1** and compare | Matches Anthropic's positioning; this pack has not established an advantage over Astra |
| Math-heavy, CAD, or computer-use-heavy work | **Astra** | Stronger vendor-reported results in these areas |
| Finished documents, decks, or spreadsheets from connected sources | Either: **ChatGPT Work** with Astra, or **claude.ai / Cowork** with Fable | Both vendors highlight this. Pick whichever ecosystem holds your data |
| Security tooling or exploit-adjacent work | Neither is smooth | Fable reroutes cyber-flagged requests to Opus 4.8. Astra can pause or end tasks |
| Everyday coding and chat | Start with Sonnet / Opus or Terra / Sol; compare lower-effort flagships if needed | Pack recommendation for managing allowance; measure task success and usage rather than assuming a smaller model always offers better value |
| Getting a second opinion on a big change | Both | Have one model review the other's diff, with the verifier-style prompt in each folder |

## Running both on one repository

1. **Keep `AGENTS.md` as the shared source of project facts:** commands, layout, conventions, boundaries.
2. **Make `CLAUDE.md` import it**, with Claude-specific additions underneath:
   ```markdown
   @AGENTS.md

   ## Claude Code
   <Fable-specific tuning, e.g. the scope/test-sprawl and targeted-edit paragraphs>
   ```
   Alternatively, have Codex read CLAUDE.md with `project_doc_fallback_filenames = ["CLAUDE.md"]`. That only applies in directories without an AGENTS.md.
3. **Keep model-specific tuning out of the shared file.**
   - Astra's style and autonomy fixes are already built into Codex's system prompt. Personal overrides go in `~/.codex/AGENTS.md`.
   - Fable's fixes go in the Claude section of CLAUDE.md or in an output style.
4. **Write boundaries so they read correctly for both models.** Give the reason, and say whether approval is actually required. "Prepare the change and ask at the end" works for both. A bare "ask before X" stalls Astra.
5. **Enforce hard guardrails outside the prompt:** Claude Code permission `deny` rules and hooks, and Codex `sandbox_mode` and `approval_policy`. Both vendors' safety reports describe rare cases of the model working around soft instructions.
