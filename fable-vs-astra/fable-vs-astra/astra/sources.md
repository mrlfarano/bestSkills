# Sources: GPT-6 Astra

Researched 2026-09-11. Each source is tagged with how it was accessed:

Evidence labels used throughout the pack:
- **Official guidance:** a claim supported by vendor documentation; not a guarantee of performance.
- **Adapted prompt:** vendor wording rewritten, shortened, or combined for this pack.
- **Pack recommendation:** an editorial choice; not vendor advice or an empirically validated result unless stated.
- **Secondary report:** a claim from commentary or an aggregator, not checked against the original measurement.
- **Unverified:** an unresolved claim, including details available only through search excerpts.

The access labels below describe retrieval provenance, not confidence or behavioral testing. A fetched page can still contain an estimate, marketing claim, or advice for an older model. Templates are adapted prompts and pack recommendations; syntax validation is not a live integration test.

- **OFFICIAL** means the page was fetched directly from an OpenAI-owned source.
- **SNIPPET** means only a search-engine excerpt was available, because help.openai.com and openai.com launch pages returned 403 to automated fetching. Re-check these in a browser.
- **SECONDARY** means a practitioner post, press article, or aggregator.

## Official OpenAI documentation

| Source | Used for |
|---|---|
| [Using GPT-6 Astra (model guide + prompting best practices)](https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra.md) | Behavior profile and every verbatim prompt snippet (OFFICIAL) |
| [GPT-6 Astra model page](https://developers.openai.com/api/docs/models/gpt-6-astra.md) | ID, knowledge cutoff, API limits (OFFICIAL) |
| [Prompting guide copy in the Codex OpenAI Docs skill](https://github.com/openai/codex/blob/main/codex-rs/skills/src/assets/samples/openai-docs/references/prompting-guide.md) | Confirms the guide text (OFFICIAL) |
| [Upgrading to GPT-6 Astra (migration reference)](https://github.com/openai/codex/blob/main/codex-rs/skills/src/assets/samples/openai-docs/references/upgrading-to-gpt-6-astra.md) | Role mapping and migration approach (OFFICIAL) |
| [Codex models.json](https://github.com/openai/codex/blob/main/codex-rs/models-manager/models.json) | Codex defaults (effort `low`, 272K/872K context, efforts through `ultra`) and built-in Astra system prompt (OFFICIAL) |
| [learn.chatgpt.com: Models](https://learn.chatgpt.com/docs/models.md) | Surfaces, Power presets, Max/Ultra, effort guidance, experimental context management (OFFICIAL) |
| [learn.chatgpt.com: Pricing](https://learn.chatgpt.com/docs/pricing.md) | Shared Work/Codex allowance, 5-hour estimates, credit rates, usage tips (OFFICIAL) |
| [learn.chatgpt.com: Prompting](https://learn.chatgpt.com/docs/prompting.md) | Goal/Context/Output/Boundaries, steer vs. queue, plugins (OFFICIAL) |
| [learn.chatgpt.com: Get started with Work](https://learn.chatgpt.com/docs/get-started-with-work.md) | When to use Work, model choice, prompt example (OFFICIAL) |
| [learn.chatgpt.com: Use ChatGPT](https://learn.chatgpt.com/docs/use-chatgpt.md) | Work capabilities (OFFICIAL) |
| [learn.chatgpt.com: Long-running work](https://learn.chatgpt.com/docs/long-running-work.md) | `/goal` and verifiable goals (OFFICIAL) |
| [learn.chatgpt.com: Personalize](https://learn.chatgpt.com/docs/personalize.md) | Personality; custom instructions stored as global AGENTS.md (OFFICIAL) |
| [learn.chatgpt.com: Memories](https://learn.chatgpt.com/docs/customization/memories.md) | Local vs. ChatGPT memory, config keys (OFFICIAL) |
| [learn.chatgpt.com: Projects](https://learn.chatgpt.com/docs/projects.md) | Project instructions, primary-folder discovery (OFFICIAL) |
| [learn.chatgpt.com: Auth](https://learn.chatgpt.com/docs/auth.md) | Sign in with ChatGPT (OFFICIAL) |
| [learn.chatgpt.com: AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md.md) | Discovery, merge order, override files, size cap, code review rules (OFFICIAL) |
| [learn.chatgpt.com: Config basics](https://learn.chatgpt.com/docs/config-file/config-basic.md) · [advanced](https://learn.chatgpt.com/docs/config-file/config-advanced.md) · [reference](https://learn.chatgpt.com/docs/config-file/config-reference.md) · [sample](https://learn.chatgpt.com/docs/config-file/config-sample.md) | Precedence, profiles as separate files, `approval_policy` changes (OFFICIAL) |
| [learn.chatgpt.com: Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md) | Inheritance, effort values, delegation behavior (OFFICIAL) |
| [learn.chatgpt.com: Speed / Fast mode](https://learn.chatgpt.com/docs/agent-configuration/speed.md) | `/fast`, `service_tier` (OFFICIAL) |
| [learn.chatgpt.com: Build skills](https://learn.chatgpt.com/docs/build-skills.md) | SKILL.md format, locations, invocation, budget (OFFICIAL) |
| [learn.chatgpt.com: MCP](https://learn.chatgpt.com/docs/extend/mcp.md) | `codex mcp add`, `[mcp_servers]` keys (OFFICIAL) |
| [learn.chatgpt.com: Developer commands](https://learn.chatgpt.com/docs/developer-commands.md) | Slash commands (OFFICIAL) |
| [learn.chatgpt.com: Approvals & security](https://learn.chatgpt.com/docs/agent-approvals-security.md) | Safety pauses by surface (OFFICIAL) |
| [learn.chatgpt.com: Enterprise model availability](https://learn.chatgpt.com/docs/enterprise/workspace-model-availability.md) | Off by default at launch, Daybreak access (OFFICIAL). Its "first two weeks" wording conflicts with the Enterprise/Edu help article, which says access doesn't turn on automatically |
| [Prompt engineering guide](https://developers.openai.com/api/docs/guides/prompt-engineering.md) · [Reasoning best practices](https://developers.openai.com/api/docs/guides/reasoning-best-practices.md) | General XML/Markdown and chain-of-thought advice. Their "Coding" section appears to be stale (OFFICIAL) |
| [GPT-6 Astra system card](https://deploymentsafety.openai.com/gpt-6-astra) | Safety evaluations, chain-of-thought monitorability concerns (OFFICIAL) |
| [AGENTS.md open standard](https://agents.md/) | Recommended sections, monorepo precedence (OFFICIAL, Agentic AI Foundation) |

## Help-center pages (snippets only; re-check in a browser)

- [GPT-5.6 and GPT-6 Pro in ChatGPT](https://help.openai.com/en/articles/20001354-gpt-56-in-chatgpt): GPT-6 Pro plans, weekly caps, Pro $200 fallback
- [Managing usage with GPT-6 Astra in Work and Codex](https://help.openai.com/en/articles/20001516-managing-usage-with-gpt-6-astra-in-work-and-codex): Plus access, 5-hour and weekly windows
- [ChatGPT custom instructions](https://help.openai.com/en/articles/8096356-chatgpt-custom-instructions): 1,500 / 5,000 character limits
- [Customizing your ChatGPT personality](https://help.openai.com/en/articles/11899719-customizing-your-chatgpt-personality): web base style and tone presets
- [Business models & limits](https://help.openai.com/en/articles/12003714-chatgpt-business-models-limits) · [Enterprise/Edu models & limits](https://help.openai.com/en/articles/11165333-chatgpt-enterprise-and-edu-models-limits)

## Secondary

- [Simon Willison: GPT-6 Astra](https://simonwillison.net/2026/Sep/3/gpt6-astra/): launch benchmarks, long-context numbers
- [DataCamp: GPT-6 Astra vs Claude Fable 5.1](https://www.datacamp.com/blog/gpt-6-astra-vs-claude-fable-5-1): vendor-reported head-to-head benchmarks and pricing
- [Artificial Analysis comparison](https://artificialanalysis.ai/models/comparisons/gpt-6-astra-vs-claude-fable-5-1): independent indexes (numbers differ by index version)
- [christopheralarcon.com: Astra and ChatGPT plans](https://christopheralarcon.com/blog/gpt-6-astra-chatgpt-plans): picker labels, Plus excluded from Chat
- [Daniel Vaughan: Astra in Codex CLI](https://codex.danielvaughan.com/2026/09/03/gpt-6-astra-codex-cli-configuration-context-notes-safety/): effort advice. **Contains outdated config keys** (`untrusted`, `[model_settings]`)
- [The Decoder: prompting tips and slop blocklist](https://the-decoder.com/openai-shares-prompting-tips-for-gpt-6-astra-including-a-blocklist-of-slop-words/)
- [Wikipedia: GPT-6 Astra](https://en.wikipedia.org/wiki/GPT-6_Astra): release dates

## Known gaps

- It isn't confirmed which ChatGPT tools (canvas, memory, image generation, deep research) work with GPT-6 Pro selected, or whether custom GPTs can use it.
- There's no official Astra guidance on XML tags, long-context prompting, or tool preambles.
- A reported "4x usage limit cut" around 2026-09-07 is unconfirmed.
- Free and Go access to Astra in Codex isn't confirmed. The catalog lists those plans, but no doc does.
- Official pages disagree on whether `project_doc_max_bytes` is per-file or combined. The Codex source (`core/src/agents_md.rs`) applies it as one combined budget and truncates the file that crosses it.
