# Claude Fable 5.1 in claude.ai and the Claude apps

How to set up claude.ai (web, desktop, mobile) and Cowork to use Fable 5.1 well on a subscription. For Claude Code, see [claude-code-setup.md](claude-code-setup.md).

## 1. Selecting Fable and effort

- **Model:** click the model name next to the send button and choose **More models** → Fable 5.1.
- **Effort:** click the model name → **Effort** → pick a level.
  - **Fable 5.1 defaults to Medium in claude.ai and Cowork**, but High in Claude Code.
  - A new effort level applies from Claude's next response.
- **Thinking is always on** for Fable 5.1 at every effort level. Thinking and effort are separate settings.

| Effort | When to use it in the app |
|---|---|
| Low | Quick questions and rewrites where depth doesn't matter. Stretches usage furthest, but Fable searches less and answers from memory more |
| Medium (default) | Most chats. Roughly matches Fable 5 quality |
| High | Hard analysis, multi-step research, anything where current facts matter |
| Extra high | The most demanding reasoning. Uses limits noticeably faster |
| Max | The deepest reasoning. Diminishing returns, and it can overthink |

**Plan reminders:**
- **Pro** has no Fable in its included limits. Every Fable message spends usage credits at API rates. Turn credits on and set a monthly cap in Settings → Usage → Usage credits. If you subscribed through the mobile app, you can only do this on the web.
- **Max** can put up to 50% of its weekly limit toward Fable.
- Chat, Cowork, and Claude Code all share the same 5-hour and weekly pool.

## 2. Instructions for Claude (account-wide)

Set these in Settings. They apply to every conversation and are the place for your role, preferred approaches, and general communication preferences.

How to write them for Fable 5.1:
1. **Describe yourself and what you use Claude for.** Context helps more than rules, because Fable does better when it understands intent.
2. **State preferences positively, with the reason.** "I read on mobile, so keep answers to a few short paragraphs" works better than "DON'T write long answers."
3. **Don't carry over anti-formatting rules** written for older, bullet-heavy models. Fable 5.1 already formats less, and the claude.ai system prompt already asks for minimal formatting. If you want *more* structure, say when you want it.
4. **Skip what the app already does.** The claude.ai system prompt already asks for concise answers and short progress notes during tool use. Write only what's different for you.
5. **Don't ask it to "show your reasoning" in answers.** That can trigger a refusal. Open the thinking summary instead.
6. **Say when you want current information checked.** At Medium effort, Fable may answer from memory on fast-moving topics.

A ready-to-paste version is in [templates/claude-ai-instructions.md](templates/claude-ai-instructions.md).

## 3. Projects

- A project is a self-contained workspace with its own chat history, knowledge base, and **project instructions**, which apply only to chats in that project.
- On paid plans, project knowledge uses retrieval (RAG), which expands capacity up to about 10x.
- **Each project keeps its own memory**, separate from other projects and from non-project chats.
- Only Team and Enterprise can share projects.

**Writing project instructions for Fable 5.1.** Anthropic has no project-specific guide, so this applies its model prompting guidance:

| Do | Example |
|---|---|
| State the goal and who it's for | "This project produces investor updates for our seed investors, who read them in five minutes." |
| Define "done" | "Done means every metric has a comparison to last month and a one-line explanation." |
| Give reasons for constraints | "Keep figures exactly as in the finance sheet, because investors reconcile against it." |
| Put reference material in knowledge, not instructions | Upload the style guide and past examples as files |
| Add a Fable fix only for a problem you've seen | Quoting example for source summaries, the mannered-prose line for writing, the search-verification line for research |
| Keep it short | A few paragraphs. Long rule lists get applied where they don't fit |

**Don't** write step-by-step procedures for judgment work, use CRITICAL or MUST emphasis, or repeat what's already in your account-wide instructions.

Three example sets of project instructions (research, writing, coding help) are in [templates/claude-ai-instructions.md](templates/claude-ai-instructions.md).

## 4. Styles

- Presets include Normal, Concise, Formal, and Explanatory.
- You can create a custom style from sample writing or from instructions: **Use style → Create & edit styles**.
- Styles control *how* Claude formats and delivers responses. That makes them a good home for the Fable 5.1 writing fixes: "lead with the outcome", the mannered-prose definition, and when to use lists.
- The Styles help article returned 404 during research, so these details come from older snippets. Confirm them in your app.

## 5. Skills in claude.ai

- You can upload skills to add repeatable behaviors or expertise.
- **Uploaded SKILL.md frontmatter accepts only** `name`, `description`, `license`, `compatibility`, `metadata`, and `allowed-tools`. Skills built for Claude Code that use other fields (`model`, `effort`, `context`, `disable-model-invocation`, and so on) **fail to upload** with "Unexpected key(s) in SKILL.md frontmatter."
- Skills written for older models are often too prescriptive for Fable. Rewrite procedures as goals, constraints, and checks.

## 6. Memory and chat search

- **Memory** is saved as individual topics while you chat. It's **on by default for Free, Pro, and Max**, and off by default on Team and Enterprise, where an owner can turn it on.
- **Chat search** (on paid plans) lets Claude reference past chats.
- Manage both in Settings → Memory, using "Search and reference chats" and "Generate memory from chats."
- Incognito chats aren't saved to memory.
- Memory that's out of date can quietly steer answers. If Claude keeps assuming something that's no longer true, check memory.

## 7. Research, web search, and connectors

- **Web search**, **Research**, Code Execution and File Creation, and Artifacts can be switched on or off per conversation or in settings.
- **Connectors** link Google Workspace, Slack, and any remote MCP server. They're included in the subscription at no extra charge.
- For research with Fable 5.1:
  - Use **High** effort, or explicitly ask it to search. At lower effort it leans on memory.
  - Ask for structure: competing hypotheses, confidence levels, a list of sources.
  - If summaries copy source passages without quote marks, add the quoting example from [prompt-snippets.md](prompt-snippets.md#quoting-sources-correctly-research-and-summaries) to the project instructions.

## 8. Safety routing in the apps

- Queries flagged by the cybersecurity safeguards route to **Opus 4.8**, and biology-flagged ones to **Opus 5**. **You aren't charged Fable prices** for rerouted requests.
- Anthropic reports Fable 5.1 safeguards trigger far less often on benign elementary biology and medical questions than Fable 5's did (85% less).
- To reduce false positives when reviewing code, ask "Are there any bugs in this program?" rather than "Does this compile?", and give context about lesser-known languages.

## 9. Working patterns that suit Fable in the app

- **Give it your hardest problems.** Everyday chat is better value on Sonnet or Opus, especially on Pro, where Fable costs credits.
- **Ask for finished deliverables.** Documents, live-formula spreadsheets, and slide decks built from a blank page are among its biggest improvements.
- **Start writing sessions with a style line** in the first message ("Please remove all mannered prose."). Anthropic found style instructions hold better there.
- **Give the reason:** "I'm preparing [X] for [who]. They need [what it enables]. With that in mind: [request]."
- **For long Cowork tasks,** define what "done" means and how Claude should check it, then let it run.
