# Sources: Claude Fable 5.1

Researched 2026-09-11. Each source is tagged by how it was read:

Evidence labels used throughout the pack:
- **Official guidance:** a claim supported by vendor documentation; not a guarantee of performance.
- **Adapted prompt:** vendor wording rewritten, shortened, or combined for this pack.
- **Pack recommendation:** an editorial choice; not vendor advice or an empirically validated result unless stated.
- **Secondary report:** a claim from commentary or an aggregator, not checked against the original measurement.
- **Unverified:** an unresolved claim, including details available only through search excerpts.

The access labels below describe retrieval provenance, not confidence or behavioral testing. A fetched page can still contain an estimate, marketing claim, or advice for an older model. Templates are adapted prompts and pack recommendations; syntax validation is not a live integration test.

- **EXACT**: raw page downloaded, quotes verbatim.
- **FETCHED**: read through a summarizing fetcher, so quotes may be close paraphrases.
- **SDK**: Anthropic's Claude API skill reference bundled with Claude Code.
- **SECONDARY**: practitioners, press, and aggregators.

## Anthropic: prompting and model docs

| Source | Used for |
|---|---|
| [Prompting Claude Fable 5.1](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-1) | Fable 5.1 behavior shifts and every 5.1-specific snippet (EXACT) |
| [Prompting Claude Fable 5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5) | Autonomy, grounding, boundaries, delegation, memory, readability, scaffolding advice (EXACT) |
| [Claude prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) | General principles, XML, long context, format control, over-triggering, research, frontend (EXACT) |
| [Prompting Claude Opus 5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5) | Contrasts for mixed Fable and Opus setups (EXACT) |
| [What's new in Claude Fable 5.1](https://platform.claude.com/docs/en/models/fable-5-1/whats-new-fable-5-1) · [Fable 5.1 overview](https://platform.claude.com/docs/en/models/fable-5-1/overview) | Capability areas, behavior changes, specs (EXACT) |
| [Choosing a model](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) | Fable vs. Opus vs. Sonnet positioning (EXACT) |
| [claude.ai system prompt for Fable 5.1](https://platform.claude.com/docs/en/release-notes/system-prompts/claude-fable-5-1) | App features and built-in formatting and progress behavior (EXACT) |
| Model migration guide, Fable 5.1 sections | Behavioral shifts and snippet wording (SDK) |

## Anthropic: launch, plans, and the system card

| Source | Used for |
|---|---|
| [Launch post: Claude Fable & Mythos 5.1](https://www.anthropic.com/claude-fable-and-mythos-5-1) | Default effort per surface, benchmarks, safeguard changes (EXACT) |
| [Claude Fable product page](https://www.anthropic.com/claude/fable) | Plans, 30-day retention, routing of flagged queries (EXACT) |
| [System card (PDF)](https://www-cdn.anthropic.com/0339e6a7c5c7b87f5c07798616dc32c215d14235/Claude%20Fable%205.1%20&%20Claude%20Mythos%205.1%20System%20Card.pdf) | Alignment findings relevant to agent guardrails (EXACT) |
| [claude.com/pricing](https://claude.com/pricing) | Fable per plan, shared usage pool (EXACT) |
| [Help Center: Fable models on your plan](https://support.claude.com/en/articles/15424964-claude-fable-models-on-your-plan) | Pro uses credits, Max capped at 50% of weekly limit (FETCHED) |
| [Help Center: usage credits](https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans) | Credits at API rates, setup (FETCHED) |
| [Help Center: model, effort, and thinking settings](https://support.claude.com/en/articles/8664678-change-the-model-effort-and-thinking-settings) | App effort selector; thinking always on (FETCHED) |
| [Help Center: personalization](https://support.claude.com/en/articles/10185728-understanding-claude-s-personalization-features) · [Projects](https://support.claude.com/en/articles/9517075-what-are-projects) · [Memory and chat search](https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context) | App features (FETCHED) |
| [Blog: choosing model and effort in Claude Code](https://claude.com/blog/claude-model-and-effort-level-in-claude-code) | Effort philosophy, when to switch models (EXACT, written for Fable 5 and Opus 4.8) |

## Claude Code docs (EXACT)

- [Model configuration](https://code.claude.com/docs/en/model-config): aliases, defaults per plan, effort, Fable and usage credits, automatic fallback, working with Fable
- [Costs](https://code.claude.com/docs/en/costs): usage-reduction tips, `/usage`, cache lifetime on subscriptions
- [Best practices](https://code.claude.com/docs/en/best-practices) · [Memory / CLAUDE.md](https://code.claude.com/docs/en/memory) · [Features overview](https://code.claude.com/docs/en/features-overview)
- [Subagents](https://code.claude.com/docs/en/sub-agents) · [Skills](https://code.claude.com/docs/en/skills) · [Output styles](https://code.claude.com/docs/en/output-styles)
- [Settings reference](https://code.claude.com/docs/en/settings-reference) · [Permissions](https://code.claude.com/docs/en/permissions) · [Permission modes](https://code.claude.com/docs/en/permission-modes) · [Hooks](https://code.claude.com/docs/en/hooks)
- [Prompt caching](https://code.claude.com/docs/en/prompt-caching): model switches are cold, and effort changes on Fable 5.1 keep the cache
- [Changelog](https://code.claude.com/docs/en/changelog): 2.1.257 added Fable 5.1, 2.1.260 caching fix, 2.1.268

## Secondary

- [Zvi Mowshowitz on the system card](https://thezvi.substack.com/p/claude-fable-51-and-mythos-51-the): commentary. Its specific percentages weren't checked against the PDF
- [wavect.io: coding with Fable](https://wavect.io/blog/coding-with-claude-fable-5/): "Fable sandwich" workflow, defensive-review framing
- [Alex McFarland: four ways to prompt Fable 5.1](https://alexmcfarland.substack.com/p/four-ways-you-should-be-prompting): "done means", verification-first
- [DataCamp: GPT-6 Astra vs Claude Fable 5.1](https://www.datacamp.com/blog/gpt-6-astra-vs-claude-fable-5-1) · [MindStudio: Astra benchmarks](https://www.mindstudio.ai/blog/gpt-6-astra-benchmarks-analysis)
- [Notebookcheck: Fable 5.1 not in Pro](https://www.notebookcheck.net/Claude-Fable-5-1-is-not-included-in-your-Pro-subscription.1385320.0.html)
- [GitHub issue #91289](https://github.com/anthropics/claude-code/issues/91289): usage-burn report on 2.1.257, before the 2.1.260 caching fix

## Known gaps and conflicts

- **Team plans:** the Help Center says premium Team seats include Fable, but the pricing page shows "No" for Team.
- **Minimum Claude Code version:** the Help Center says 2.1.255, the Claude Code docs say 2.1.257. This pack uses 2.1.257, and recommends 2.1.260 or later.
- **Usage burn rate:** there's no official figure for how much faster Fable uses limits than Opus or Sonnet.
- **Styles:** the Help Center article returned 404, so the details come from older snippets.
- **Research mode:** current details weren't verified.
- **Verification advice:** the Fable 5 prompting page says to make self-verification explicit in long-run prompts, while the Claude Code docs say to skip verification reminders for Fable. This pack reads them as compatible: skip generic reminders, and design real verification for long runs.
