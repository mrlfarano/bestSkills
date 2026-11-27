# 05 — Tools & Stack: What You'll Actually Use

*Every tool explained in plain English: what it is, what it's for, what it costs, and whether you need it now.*

> **Prices and product details change fast.** Everything here reflects mid-2026. Check current pricing before quoting anything to a client.

---

## The minimum kit

If you only set up four things, set up these:

| # | Tool | What it does for you | Cost |
|---|---|---|---|
| 1 | **An AI coding agent** (Claude Code) | Builds things for you from plain-English descriptions | ~$20–200/mo |
| 2 | **MCP connections** | Plugs that AI into the business's real systems | Free (part of the tools) |
| 3 | **A note/doc tool** | Where your process maps live | Free |
| 4 | **A spreadsheet** | Test sets, ROI calculations, volume analysis | Free |

That's genuinely enough to run a complete audit and build a first working system.

---

## 1. AI coding agents — the thing that replaces "learn to code"

### What they are
You describe what you want in ordinary English. The agent writes the code, runs it, sees the errors, fixes them, and repeats until it works. It can read your files, edit them, run commands, and browse documentation.

**This is the reason a non-technical person can do this job in 2026 and couldn't in 2023.**

### The main options

**Claude Code** — runs in your terminal, best-in-class at multi-step work on real codebases, connects to MCP servers natively. Available as a CLI, a desktop app, in the browser at claude.ai/code, and as VS Code / JetBrains extensions. Included with Claude Pro/Max subscriptions or usable via API billing.

**Cursor** — a code editor with AI built in. More visual, gentler if you like seeing files in a window.

**GitHub Copilot / Codex / Gemini CLI** — same family of idea, different vendors.

**Recommendation for a beginner:** start with **Claude Code in the terminal**. The terminal is uncomfortable for two days and then it isn't, and the terminal-native tools are meaningfully better at doing whole tasks rather than autocompleting lines.

### How to actually use it as a non-technical person

**Do:**
- Describe the *outcome* and the *context*, not the implementation. "I have a folder of invoice PDFs. I want a spreadsheet with supplier, date, amount, and VAT for each one. Some are scans."
- **Paste in your process map.** Literally. Your Step 1 document is the best specification you will ever have.
- Tell it when something's wrong in plain English: "it crashed on the third file, here's the error."
- Ask it to explain: "what does this file do? explain it to someone who doesn't code."
- Ask it to test itself: "write me a test that runs this across all 40 files in the examples folder and reports how many worked."

**Don't:**
- Accept something you haven't seen work on real data
- Let it touch a client's live system before you've watched it on copies
- Assume it's right because it's confident (it has the same failure mode you're designing around)

### Your first exercise
> "Create a folder with 10 PDF invoices in it. Ask the agent to build a script that reads them all and produces a CSV with supplier name, invoice date, and total. Then deliberately put a corrupted file and a handwritten scan in the folder and see what happens."

That last sentence is the whole of Step 3 in miniature.

---

## 2. MCP — the most important thing to understand

### What it is
**Model Context Protocol.** A standard way to plug an AI into a tool it doesn't own, so it can read from it and act in it.

Before MCP, connecting an AI to Notion meant somebody writing custom code for Notion. And for Slack. And for Google Drive. And for each one again for the next AI. MCP made it one standard: build the connector once, any AI can use it.

### Why it matters more than anything else on this page
Step 3 of the method says: **build on what the business already runs.** An agent is only worth what it can reach. The business with the $5M finance system is never moving off it — so your entire job is getting everything else talking to it.

**MCP is how you do that without a six-month integration project.** For a non-technical FDE, understanding MCP is the difference between "I can only build toys" and "I can connect an AI to your actual business."

### What it looks like in practice
You install a small connector (an "MCP server"), give it permission to access an account, and the AI can then use that tool. Common ones available off the shelf:

- Google Drive, Gmail, Google Calendar
- Notion
- Slack
- GitHub
- Databases (Postgres, MySQL, and others)
- Stripe
- Linear, Jira, Asana
- Salesforce, HubSpot
- Filesystem (your own computer's files)
- Web browsing / search

### Your first exercise
Connect an AI assistant to one system you use daily — Google Drive is the easiest — and ask it to find something and summarise it. Then ask it to *create* something. The moment it writes to a real system, the job becomes real.

### The safety rules (learn these before you touch a client's systems)
1. **Read-only first.** Always. Only grant write access once you trust the behaviour.
2. **Use a separate account with limited permissions**, never the owner's admin login.
3. **Sandbox first.** Copy of the data, test workspace, dummy records.
4. **Log everything the agent does.** You will need to answer "what did it do on Tuesday?"
5. **Assume text from outside can contain instructions.** If it reads customer emails, a customer can try to instruct it.

---

## 3. Where the AI itself comes from

**Claude** (Anthropic) — strong at long documents, following complex instructions, and agentic multi-step work.
**GPT** (OpenAI) — broad, huge ecosystem, strong voice/realtime.
**Gemini** (Google) — very large context, strong on Google Workspace integration.
**Open models** (Llama, Mistral, Qwen) — run on your own hardware. The answer when a client says "our data cannot leave the building."

### What this costs to run
You pay per token (roughly, per chunk of a word) in and out.

Rough current shape:
- Cheap/small models: fractions of a cent per typical request
- Frontier models with reasoning: a few cents to tens of cents per complex multi-step request

**How to estimate for a client:**
```
(requests per month) × (cost per request) = monthly AI cost
```
A workflow running 5,000 times a month with multi-step reasoning commonly lands somewhere in the **$200–$1,500/month** range. Get a real number by running 20 real cases and reading the actual usage, then multiplying. **Never quote a client from a guess.**

**Cost control levers:** use a smaller model for the easy 80% and a big one only for hard cases; cache repeated context; don't send whole documents when a paragraph will do; batch overnight work.

---

## 4. Automation platforms (build without much code)

**n8n** — visual workflow builder. Drag boxes, connect them, add an AI step. Self-hostable and free if you run it yourself; cloud plans available. Has a huge library of pre-built connectors and works well alongside AI coding agents — you can have Claude Code build and modify n8n workflows for you via n8n's MCP integration.

**Zapier / Make** — simpler, more consumer-friendly, more expensive at volume. Fine for small businesses with light volume.

**Retool** — build internal tools and admin interfaces fast. Useful when your human-in-the-loop step needs somewhere for a person to review and approve.

### When to use these vs. code
| Use a platform when | Write code (via an agent) when |
|---|---|
| Small business, low volume | High volume or cost-sensitive |
| Standard connectors exist | The system needs a custom integration |
| The client needs to maintain it themselves | You need real testing and version control |
| Speed to first demo matters most | Logic is genuinely complicated |

**Real talk:** platforms get you to a demo faster, and they hit a wall. Most serious FDE work ends up as code because the failure handling in Step 3 is hard to express in boxes and arrows. Start with a platform if it gets you moving; don't be surprised when you outgrow it.

---

## 5. Evals and testing tools

Start with a **spreadsheet.** Genuinely. Columns: input, expected output, actual output, pass/fail, notes. Thirty rows. That's a valid eval suite and it's how most people should start.

When you outgrow it:
- **Promptfoo** — simple, config-file based, good first step up
- **LangSmith**, **Langfuse**, **Braintrust** — record what the system did in production, build test sets from real traffic, track scores over time
- **DeepEval** — testing-framework style

**What actually matters is not the tool.** It's having 20–50 real cases with known answers, and reading the failures with your own eyes. Every one of these tools is a nicer spreadsheet.

---

## 6. Where things run

**Your laptop** — fine for the audit phase and early prototypes. Not fine for anything a client depends on, because it stops when you close the lid.

**A small cloud server** (Railway, Render, Fly.io, a basic AWS/GCP instance) — the normal answer for a small deployment. Tens of dollars a month.

**The client's own cloud** — the normal answer for anything enterprise. They'll have opinions and a security team.

**On-premise / air-gapped** — when data legally cannot leave. Changes everything about what you can use; find out early, not late.

**The question to ask in week one:** *"Where is this data allowed to live, and who has to approve that?"* Discovering the answer in month three has killed a lot of projects.

---

## 7. The everything-else list

| Need | Tool | Notes |
|---|---|---|
| Process maps & docs | Notion, Google Docs, Obsidian, plain Markdown | Markdown files are best if you want AI to read them |
| Diagrams | Mermaid (text→flowchart), Excalidraw, Miro | Ask an AI to write Mermaid for you |
| Screen recording | Loom, QuickTime, OBS | For shadowing sessions — **always ask permission** |
| Test sets & ROI | Google Sheets / Excel | Don't over-engineer this |
| Code storage | GitHub | Private repos, free |
| Secrets | 1Password, Doppler, or `.env` files | **Never in a doc, screenshot, or repo** |
| Transcription | Whisper, Otter, built-in phone recorders | For shadowing interviews |
| Databases | Postgres, SQLite, Supabase | SQLite for prototypes, Postgres for real |
| Scheduling jobs | Cron, the platform's built-in scheduler | For "run this every night" |

---

## Your setup checklist

**Week 1**
- [ ] Install an AI coding agent and complete one throwaway project
- [ ] Get comfortable in the terminal (2–3 hours is enough)
- [ ] Connect one MCP server to a system you use
- [ ] Make it do something *read-only* on real data
- [ ] Set up GitHub and push one thing to it

**Week 2**
- [ ] Set up a `.env` file and use an API key from it correctly
- [ ] Build one thing that reads from a system and writes to another
- [ ] Deliberately break it three ways and handle the breakage
- [ ] Make a spreadsheet with 10 test cases and score your thing

**Before you touch a client's systems**
- [ ] I know where their data is allowed to live
- [ ] I have read-only access first, on a separate limited account
- [ ] I'm testing on a copy, not the real thing
- [ ] Every action the agent takes is logged
- [ ] No credential of theirs is in any document, screenshot, or repo I control
- [ ] I've agreed in writing what the agent is and isn't allowed to do

---

## A warning about tool obsession

The tools are not the hard part. Anyone can sign up for them, and most businesses already have.

**The hard part is knowing what to point them at.** That's Steps 0–2, and no tool does it for you. A person who has shadowed four real jobs and can only use a spreadsheet and one AI agent is worth far more than someone with a perfectly configured stack and no idea which process to attack.

Set the tools up in a week. Then go and watch somebody work.

---

**Next:** `06-the-audit-playbook.md`
