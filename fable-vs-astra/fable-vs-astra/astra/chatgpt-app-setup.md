# GPT-6 Astra in the ChatGPT App

How to set up ChatGPT Chat and ChatGPT Work to use Astra well on a subscription. For Codex, see [codex-setup.md](codex-setup.md).

## 1. Finding Astra in the picker

**Unverified:** Chat plan eligibility below comes from help-center excerpts and secondary reports. Re-check the current picker and plan page; Work/Codex documentation alone does not establish Chat availability.

| Where | What it's called | Notes |
|---|---|---|
| **Chat** (web, desktop, mobile) | **GPT-6 Pro** | Pro $100, Pro $200, Business, and Enterprise only. **Plus doesn't get it in Chat** |
| **ChatGPT Work** / desktop **Power** presets | Astra Light · Astra Medium · Astra Extra High (alongside Terra Light, Sol Light, Sol Medium) | Presets documented for eligible Pro, Business ($100), and Enterprise accounts. Plus also has Astra in Work, but its preset list can differ. Open **Advanced** to pick `gpt-6-astra`, a reasoning effort, or a speed directly |
| **Max** | Gives the selected model more time on a single task | If you don't see it, enable it in app settings |
| **Ultra** | Splits work across parallel subagents | Settings > Configuration > **Ultra in model picker slider** |

OpenAI's guidance on the Power presets: *"Start with the default Power setting available to your account. Move toward **Smarter** for deeper reasoning or **Faster** for faster, lower-cost work."*

**Enterprise and Edu:** Astra is off by default at launch and does **not** turn on by itself after two weeks. During the initial rollout, your organization needs Daybreak access. After that, a workspace owner or admin has to enable Astra for the workspace or for specific roles or groups. Enabling it in the workspace does not grant API access. (OpenAI's docs page and help center disagree on the two-week detail. The help center says access doesn't turn on automatically.)

## 2. Limits, and how to make them last

**Chat (GPT-6 Pro):**

| Plan | Allowance |
|---|---|
| Pro $100 | 50 messages per week, shared with GPT-5.6 Sol Pro |
| Pro $200 | 200 messages per week. When you run out, ChatGPT falls back to GPT-5.6 Thinking at Medium |
| Business Standard | 15 Pro messages per month |
| Business Premium | 50 Pro messages per week |

These numbers come from help-center excerpts, so re-check them at help.openai.com.

**Work (shared with Codex):** OpenAI estimates Astra at 5–45 messages per 5 hours on Plus, 25–225 on Pro 5x, and 100–900 on Pro 20x. A weekly window can apply on top of that, and you need allowance left in both windows to continue. If you hit the limit mid-turn, the current turn is allowed to finish.

OpenAI's tips for stretching your allowance:
- Keep prompts and attached source material tight.
- Ask for output that's the size you actually need.
- Keep AGENTS.md small and connect fewer MCP servers or plugins.
- **Switch to a smaller model for routine tasks.** By OpenAI's 5-hour estimates, Terra gets roughly 5x as many messages as Astra, and Luna roughly 50x. (The multipliers are calculated from OpenAI's table; OpenAI doesn't state them.)

A practical routine: draft and explore with Sol or Terra, then switch to Astra (or GPT-6 Pro) for the hard pass. Examples of a hard pass: the final analysis, the tricky refactor plan, or reviewing a finished draft.

## 3. Personality and custom instructions

**Personality.** In the desktop app and Codex, set Friendly, Pragmatic, or None under Settings > Personalization. On web, the base style and tone presets include Default, Professional, Friendly, Candid, Efficient, and others. Personality changes tone, not capability. **Pragmatic** is the closest match if you want less formatting and fewer flourishes.

**Custom instructions** apply across chats. Reported character limits are 5,000 for Plus and higher and 1,500 for Free and Go (unverified; help-center excerpts). **In Codex surfaces, personal instructions are stored as global `AGENTS.md`.** The [personalization documentation](https://learn.chatgpt.com/docs/personalize) establishes this storage location, not automatic synchronization from every ChatGPT web setting. Inspect the coding client's loaded instructions separately.

How to write custom instructions for Astra:
1. **State your autonomy preference once and clearly.** Astra's default is to ask when input could change the result. If you want it to proceed on reasonable assumptions, say so using the snippet wording.
2. **State the writing style you want.** Astra defaults to scannable Markdown, so if you want prose, use the prose-default snippet.
3. **Don't include conflicting rules.** "Be brief" alongside "be thorough and cover all edge cases" makes a literal instruction-follower stall or hedge.
4. **Describe yourself and your context,** such as your role, tools, and the level of expertise to assume. Context beats rules.
5. **Skip generic filler** like "be accurate and helpful". It adds characters and changes nothing.

Two ready-to-paste versions are in [templates/chatgpt-custom-instructions.md](templates/chatgpt-custom-instructions.md).

## 4. Memory

- ChatGPT web uses **ChatGPT memory**. Local Codex clients keep a **separate local memory store** under `~/.codex/memories/`. It's off by default; turn it on in Settings > Personalization.
- OpenAI's advice: *"Treat memories as a helpful recall layer, not as the only source for rules that must always apply."* Put rules that must always hold in custom instructions, project instructions, or AGENTS.md.
- Stale memories can act like conflicting instructions. If Astra keeps doing something odd, look through your saved memories.
- Not confirmed: whether memory is active when **GPT-6 Pro** is selected in Chat. One unverified excerpt says Pro mode disables Memory, Canvas, and image generation.

## 5. Projects

- A project groups related chats, files, instructions, and sources. **Project instructions apply to every chat in it**, including both Chat and Work chats.
- A ChatGPT project doesn't give access to a folder on your computer. In the desktop app with Codex, the project's **primary folder** is what drives automatic discovery of AGENTS.md, skills, and `config.toml`. Secondary folders are searchable but their instruction files aren't auto-loaded.
- **Use project instructions for:** the audience, the deliverable standards, the sources to trust, and the one or two hard boundaries (for example, "never send or publish anything; return drafts"). Leave global preferences in custom instructions so the two don't conflict.

Here's an example of project instructions built on the Goal / Context / Output / Boundaries structure:

```text
This project produces weekly competitive-intelligence briefs for our product leadership team (non-technical, skim on mobile).

Sources: the "Competitors" folder in @Google Drive and the #market-intel Slack channel. Treat press releases as claims, not facts; say when something is unconfirmed.

Briefs lead with the two or three changes that affect our roadmap, then supporting detail in short paragraphs. Use a table only for side-by-side pricing or feature comparisons.

Carry each brief through to a finished draft without asking for intermediate approval. Don't send, post, or share anything; return the draft here for review. Before finishing, check that every claim links to its source.
```

## 6. ChatGPT Work

**When to use it:** OpenAI says *"Use Chat when you want an answer, explanation, brainstorm, or short draft. Use ChatGPT Work when you want ChatGPT to complete a task with a clear outcome, such as a brief, deck, analysis, recurring update, workflow, or file you can review and use."*

**What it can do:** research, work with files, use plugins (Google Drive, Gmail, Slack, GitHub, and others), create documents, decks, spreadsheets and PDFs, generate images, build Sites, use the browser and Computer Use, run code, delegate to subagents, and run scheduled tasks.

**Model choice:** OpenAI's guidance is *"Choose GPT-6 Astra for demanding work that needs careful reasoning, visual judgment, or a polished final file. For simpler tasks, consider Sol, Terra, or Luna."*

**Prompting Work well:**
- Use **Goal / Context / Output / Boundaries** (see [prompting-guide.md](prompting-guide.md#2-prompt-structure-goal-context-output-boundaries)).
- Type **`@`** to name a plugin or source explicitly (for example, "Use @Google Drive for the source docs").
- End with a **check it can run on its own result**, such as "Before you finish, check that every next step has an owner and due date."
- Say whether you want a **draft for review** or a finished result. Astra will otherwise ask at intermediate steps.
- For long jobs, use **`/goal`** with an outcome, the constraints, and how it can verify completion. If the outcome is unclear, run **`/plan`** first.

**Safety pauses:** Astra is monitored in Work. A task can be paused, sometimes after the step that triggered it. In Work you can review the findings and resume.

## 7. Custom GPTs, canvas, deep research, agent mode

Here is what could and couldn't be verified as of 2026-09-11:
- Custom GPTs support image generation, data analysis, web search, and canvas. **Whether a custom GPT can be pinned to GPT-6 Pro or Astra wasn't found.**
- Current OpenAI docs present **ChatGPT Work**, Browser, and Computer Use as the agentic surfaces. Separately named "agent mode" and "deep research" features aren't documented alongside Astra.
- If you rely on any of these, test them with GPT-6 Pro selected before building a workflow around them.
