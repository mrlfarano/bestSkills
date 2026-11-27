# 16 — The Build Walkthrough: Days 31–50, For People Who Have Never Coded

*This is the file the rest of the pack was missing. Everything before this is thinking. This is the part where you make something that works.*

---

## Read this first

**The honest version of "you don't need to code":**

You don't need to be a software engineer. You do not need to memorise syntax, learn algorithms, or write code from a blank page. An AI agent does that.

But you **do** need to become technical enough to be dangerous. Specifically, you need to be able to:

- Open a terminal and not panic
- Install things and understand roughly what happened
- Read an error message and describe it accurately
- Look at 30 lines of code and say what it does
- Handle a password/API key without leaking it
- Tell when the AI has done something stupid

That's a real floor. It's maybe 20–30 hours of discomfort. It is far below "learn to program" and far above "you don't need to know anything."

**What this file gives you:** six sessions, in order, each 1–3 hours. At the end you will have a working thing that reads real data, uses AI to make a judgement, connects to a real system, handles its own failures, and can be run by someone who isn't you.

**Rule for all six sessions:** when something breaks — and it will, constantly — that is not a sign you're failing. Debugging *is* the activity. A professional engineer's day looks exactly like this.

---

# Session 0 — Terminal survival (45 minutes)

The terminal is a window where you type commands instead of clicking. It's uncomfortable for about two days and then it's just a tool.

## Open it

- **Mac:** `Cmd + Space`, type "Terminal", Enter.
- **Windows:** Start menu → "PowerShell" → open **Windows PowerShell**.
- **Linux:** you already know.

You'll see something ending in `$` or `>`. That's the prompt. It's waiting.

## The eight commands that cover 95% of what you'll do

Type each one, press Enter, look at what happens. Don't move on until you've done all eight.

| Command | What it does | Mac/Linux | Windows |
|---|---|---|---|
| Where am I? | Prints current folder | `pwd` | `pwd` |
| What's here? | Lists files | `ls` | `ls` |
| Go into a folder | Changes directory | `cd Desktop` | `cd Desktop` |
| Go back up one | | `cd ..` | `cd ..` |
| Go home | | `cd ~` | `cd ~` |
| Make a folder | | `mkdir fde-practice` | `mkdir fde-practice` |
| Clear the screen | | `clear` | `cls` |
| Stop something running | Interrupt | `Ctrl + C` | `Ctrl + C` |

## Three things that will confuse you, explained now

**1. Spaces in names break things.** `cd My Documents` fails. Use quotes: `cd "My Documents"`.

**2. Tab completes.** Type `cd Desk` then press **Tab**. It fills in `Desktop`. Use this constantly — it prevents typos and proves the folder exists.

**3. Up arrow repeats.** Press ↑ to get your last command back. You'll use this hundreds of times a day.

## Your exercise

```
cd ~
mkdir fde-practice
cd fde-practice
mkdir invoices
ls
pwd
```

If the last command printed something ending in `/fde-practice`, you have passed Session 0.

**Do not skip this.** Every session below assumes you can navigate to a folder without thinking about it.

---

# Session 1 — Install the agent and have your first conversation (1 hour)

## Install Claude Code

> ⚠️ Install methods change. If a command below fails, go to **docs.claude.com/en/docs/claude-code** and use whatever the install page says today. That page is the source of truth, not this file.

**Mac / Linux:**
```
curl -fsSL https://claude.ai/install.sh | bash
```

**Windows (PowerShell):**
```
irm https://claude.ai/install.ps1 | iex
```

**If you already have Node.js**, this also works on any platform:
```
npm install -g @anthropic-ai/claude-code
```

Then close and reopen your terminal, and check it worked:
```
claude --version
```

If that prints a version number, you're in. If it says "command not found," see **Troubleshooting** at the bottom — this is the single most common first-day problem and it has a boring fix.

## First run

```
cd ~/fde-practice
claude
```

It'll ask you to log in (browser window) and to approve the folder it's working in. Say yes.

You now have an AI agent sitting inside a folder on your computer, able to read and write files in it.

## The one mental model that matters

**You are not writing code. You are managing someone who writes code.**

A good manager:
- Describes the outcome, not the implementation
- Gives context and examples
- Says "that's wrong, here's what happened" instead of re-explaining from scratch
- Checks the work

A bad manager says "make it better" and gets annoyed.

## Your first three prompts

Type these one at a time and read what comes back.

**1.**
```
Create a file called hello.txt containing the words "it works".
Then show me the contents.
```

**2.**
```
Explain to me, as if I have never programmed, what you just did
and where that file now lives on my computer.
```

**3.**
```
I'm learning to use you as a non-technical person building
business automations. What are the three things beginners
most often get wrong when working with you?
```

That third one is not filler. Read the answer properly.

## Exercise: break something on purpose

```
Create a Python script that divides 10 by a number I supply.
Then run it with the number 0 and show me what happens.
```

You'll see an error. **Read it.** Then:

```
Explain that error message to me in plain English,
then fix the script so it handles that case gracefully.
```

**You just did the entire job in miniature:** built the happy path, found the failure, handled the failure. Everything from here is a bigger version of this.

---

# Session 2 — Your first real script (2 hours)

**Goal:** a folder of messy documents in, a clean spreadsheet out.

This is the single most common shape of real FDE work. Learn it once and you'll reuse it forever.

## Set up

Put 10 real-ish documents in `~/fde-practice/invoices` — invoices, receipts, quotes, anything with structure. Use your own; don't use a client's yet.

```
cd ~/fde-practice
claude
```

## The prompt

Notice how much context this gives. **Vague prompts are the number one beginner mistake.**

```
I have a folder called `invoices` with about 10 PDF invoices in it.

I want a Python script that:
- reads every PDF in that folder
- extracts: supplier name, invoice date, invoice number, total amount, VAT/tax amount
- writes one row per invoice to a file called invoices.csv
- prints a summary at the end: how many files processed, how many succeeded

Important:
- I am not a programmer. Explain what you're installing and why.
- If a file can't be read, don't crash - record it as failed and carry on.
- Tell me what to type to run it.

Build it, then run it on my actual folder and show me the output.
```

## What happens next

It will install some libraries, write a script, run it, hit an error, fix it, and run it again. **Let it.** That loop is the work.

## Then — and this is the important bit — inspect it

```
Show me the script and explain what each section does,
in plain English, as if to someone who has never seen code.
```

**Read the explanation.** You're not memorising it. You're building the ability to look at a file and know roughly what's happening — which is the difference between driving the agent and being at its mercy.

## Now break it deliberately

Add these to the folder and re-run:
1. A PDF that's a **photo/scan** of an invoice, not real text
2. An **empty** file named `broken.pdf`
3. A file in a **different language**
4. A **duplicate** of one invoice, renamed

Then:
```
I added four problem files. Run it again and show me exactly
what happened with each one. For any that failed, tell me
whether the failure was handled cleanly or whether it crashed.
```

**Write down what broke.** That list is the beginning of your failure-mode thinking from `12-failure-modes.md` — and it's now something you've experienced rather than read about.

## Session 2 is complete when

- [ ] A CSV exists with real data in it
- [ ] You can explain roughly what the script does
- [ ] You deliberately broke it four ways
- [ ] It survives all four without crashing

---

# Session 3 — Add judgement (2 hours)

Session 2 extracted facts. That's `SOFTWARE` in the three filters — deterministic, no AI needed.

Now add the part that actually needs a model: **reading something messy and forming an opinion.**

## The prompt

```
I want to extend this. For each invoice, I also want to categorise
the spend into one of exactly these categories:

  OFFICE_SUPPLIES, SOFTWARE, PROFESSIONAL_SERVICES,
  TRAVEL, UTILITIES, MARKETING, OTHER

This needs an AI model because the supplier name and line items
are messy free text.

Requirements:
- Use the Anthropic API. Walk me through getting an API key
  and storing it safely - I don't know how to do this.
- The model must ONLY return one of those exact category names.
- If it is not confident, it must return UNCLEAR rather than guessing.
- Add two new CSV columns: category, and confidence (high/medium/low).
- Print the cost of the run at the end if you can.

Explain the API key step slowly. I've never done it.
```

## The API key — the part where people leak credentials

Follow what it tells you, but understand the shape:

1. You get a key from the provider's console. It looks like `sk-ant-api03-xxxxx...`
2. It goes in a file called **`.env`** in your project folder:
   ```
   ANTHROPIC_API_KEY=sk-ant-api03-xxxxxxxxxxxx
   ```
3. A file called **`.gitignore`** must contain `.env` so it never gets shared
4. The script reads it from there

### 🚨 The rules. Learn these now, not after an incident.

- **Never** paste a key into a chat, a document, a screenshot, a Slack message, or a support ticket
- **Never** commit `.env` to GitHub
- **Never** put a key directly in the script — even "temporarily"
- **Never** use a client's key on your own machine without written agreement
- If a key is ever exposed, **revoke it immediately** in the provider console. It takes 10 seconds and costs nothing.

Ask the agent to verify you:
```
Check that my .env file exists, that .gitignore contains .env,
and that my API key does not appear anywhere in any file that
would be shared. Tell me if I've made a mistake.
```

**Leaking a client's credentials is a career event.** This 60 seconds of checking is the cheapest insurance in the job.

## Now test the judgement

Run it on your 10 invoices. Then:

```
Show me the category it assigned to each invoice, next to the
supplier name. I want to check them myself.
```

**Check every one with your own eyes.** Some will be wrong. That's not a bug — it's the thing you're going to spend the rest of your career managing.

Then:
```
Run the same 10 invoices three times and show me whether any
invoice got a different category on different runs.
```

If any changed, **you have just personally observed non-determinism** — the reason `13-evals-and-testing.md` exists. This is worth doing even though it costs a few cents.

## Session 3 is complete when

- [ ] Categories are being assigned by a model
- [ ] Your API key is in `.env` and `.env` is in `.gitignore`
- [ ] `UNCLEAR` is a real output the system can produce
- [ ] You ran it three times and looked for instability
- [ ] You know what the run cost

---

# Session 4 — Connect it to a real system (2–3 hours)

**This is the session that matters most.** Everything before this ran on your laptop against files you put there. Real FDE work means reaching into systems a business already uses.

Remember the rule: **an agent is only worth what it can reach.** You never make a business migrate. You connect to what they already run.

## Start read-only, on your own account

Use **your own** Google Drive, Notion, or Slack. Not a client's. Read-only first.

## Add an MCP connection

```
claude mcp add --help
```

Read what that prints. Then ask the agent to do it with you:

```
I want to connect you to my Google Drive so you can read files
from it. Walk me through adding the MCP server step by step.

I'm not technical. After each step, tell me how to check it worked
before we move to the next one.

Start with read-only access only.
```

> Available connectors and their exact setup change often. If a specific connector doesn't exist or has moved, ask the agent to check the current MCP documentation and adapt. The concept is stable even when the commands aren't.

## Verify it can actually see

```
List the 10 most recently modified files in my Google Drive
and tell me what each one is.
```

If that works, **you have just done the thing this whole role is built on.** An AI can now see inside a real system that it doesn't own.

## Now make your invoice tool use it

```
Change the script so that instead of reading PDFs from a local folder,
it reads them from a Google Drive folder called "invoices".

Everything else stays the same.

Then tell me: what new ways can this now fail that it couldn't before?
```

**That last question is the whole point.** The answer includes: the folder doesn't exist, permission revoked, network down, rate-limited, someone renamed the folder, a file is still uploading. Every integration adds failure modes. Get in the habit of asking.

## Write, carefully

Only once reading works reliably:

```
Now I want it to write the results back - create a Google Sheet
with the extracted data.

Before you build it: what could go wrong when writing that
couldn't go wrong when reading? Tell me first, then build it
so those cases are handled.
```

### The safety rules for touching real systems

1. **Read-only until you have a reason otherwise**
2. **A separate limited account**, never an owner's admin login
3. **Test on a copy** — a duplicate folder, a test workspace, dummy records
4. **Log everything** the agent does
5. **Never point a first build at production data**

## Session 4 is complete when

- [ ] An MCP connection works
- [ ] The agent read real data from a real system
- [ ] Your tool runs against that system instead of local files
- [ ] You listed the new failure modes the connection introduced
- [ ] You know how to revoke the access you granted

---

# Session 5 — Build for the failures (2 hours)

You now have something that works when everything goes right. That thing is worth nothing.

> **When there's one way something can go right, there are a thousand ways it can go wrong.**

## Make the agent attack your own build

```
Act as a hostile reviewer of this system.

List 15 specific ways it can produce a wrong result or fail,
ordered by how likely they are in real business use.

For each one, say whether it currently fails loudly (crashes,
obvious) or silently (wrong answer that looks right).

Be harsh. Do not reassure me.
```

**The silent failures are the dangerous ones.** A crash tells you something's wrong. A confidently wrong category goes into someone's accounts.

## Handle the top five

```
Take the five most dangerous items from that list and fix them.

For each one tell me: what you changed, and how I could
verify the fix myself.
```

## Add the three things every FDE build needs

**1. An explicit "I don't know" path**
```
Make sure that whenever the model is not confident, the row is
marked NEEDS_REVIEW and written to a separate file called
review_queue.csv - with enough context that a human could
decide without opening the original document.
```

*An escalation that just says "needs review" is a new job you created, not one you removed.*

**2. Hard rules in front of the model**
```
Add a rules layer that runs BEFORE the model, in plain code,
not as prompt instructions:

- any invoice over 5000 always goes to review, whatever the model says
- any supplier on a watchlist file always goes to review
- any invoice dated in the future is rejected as an error

These must not be overridable by the model.
```

*This is the company-card refund rule, implemented. Anything your discovery turned up as a load-bearing undocumented rule goes here — in code, not in a prompt.*

**3. A log of every decision**
```
Log every invoice processed: timestamp, filename, what was extracted,
what category was assigned, confidence, whether a hard rule fired,
and whether it went to review.

I need to be able to answer "what did this do on Tuesday and why?"
```

## Session 5 is complete when

- [ ] You have a written list of 15 failure modes
- [ ] The top five are handled
- [ ] `NEEDS_REVIEW` exists and produces a usable queue
- [ ] Hard rules run in code, before the model
- [ ] Every decision is logged

---

# Session 6 — Make it usable by someone who isn't you (2 hours)

A thing only you can run is a demo. Handover is the deliverable.

## Build the eval harness

This connects directly to `13-evals-and-testing.md`.

```
Build me a test harness:

- reads test_cases.csv with columns: filename, expected_category
- runs the system on each
- outputs a score, plus a list of every case it got wrong
  with what it said vs what was expected
- groups failures by type

Then create the CSV with the right headers so I can fill it in.
```

Fill it with **20+ real cases** — normal, edge, nasty, and replays. Run it. **Read every failure individually.** Fix. Re-run everything.

Record the progression:
```
v1 → 68%
v2 → 81%   (added hard rules)
v3 → 94%   (rewrote category definitions with examples)
```

**That three-line record is one of the most persuasive things you can put in front of a client or an interviewer.**

## Make it runnable

```
Write a README.md for someone non-technical who has to run this
after I've gone. Include:
- what it does, in one paragraph
- exactly what to type to run it
- what to do when it fails (the top 5 errors and their fixes)
- where the log file is
- how to turn it off
- who to call

Then create a single command that runs the whole thing,
so they don't need to remember arguments.
```

## The 3-minute demo video

Record your screen. Show: the input, the command, the output, one failure being caught and sent to review, and the log.

**This is your portfolio.** It answers "can you actually build?" in a way no CV line does.

## Session 6 is complete when

- [ ] An eval harness runs against 20+ real cases
- [ ] You have a score and a version history
- [ ] A README exists that a non-technical person could follow
- [ ] A single command runs everything
- [ ] You have a 3-minute recording

---

# Troubleshooting: the eight things that will actually happen

**`command not found: claude`**
The install worked but your terminal doesn't know where it went. Close the terminal completely and open a new one. If still failing, the install location isn't on your PATH — paste the exact error to the agent (in a browser chat) and ask how to add it on your OS.

**`permission denied`**
You're trying to write somewhere you're not allowed. Don't reflexively add `sudo` — first check you're in the right folder with `pwd`.

**`ModuleNotFoundError: No module named 'x'`**
A library isn't installed. Tell the agent: "I got ModuleNotFoundError for x, install it and tell me what it does."

**`RateLimitError` / `429`**
You're calling the API too fast. Ask the agent to add retries with backoff. This will also happen in production — good to meet it now.

**`401` / `AuthenticationError`**
Your API key is wrong, expired, or not being read. Check `.env` exists, the name matches exactly, and there are no quotes or spaces around the value.

**The agent goes in circles on the same bug**
Stop it (`Ctrl + C`). Then: *"Stop. Step back and explain what you think the problem is and what you've already tried. Don't write any code yet."* Making it reason before acting breaks the loop most of the time.

**It rewrote something that was working**
This is why you use Git. Before any big change: `git init`, `git add -A`, `git commit -m "working version"`. Then you can always get back.

**It confidently claims something works and it doesn't**
The model has the exact failure mode you're designing around. **Always run it yourself and look at the actual output.** Never accept "done!" as evidence.

---

# What "good enough to stop" looks like

You are ready to move to Phase 4 when you can honestly say:

- [ ] I can navigate the terminal without looking anything up
- [ ] I can install something and roughly understand what happened
- [ ] I can read an error and describe it accurately to the agent
- [ ] I can look at a script and say what it does
- [ ] I handle API keys correctly, automatically
- [ ] I have built something that reads real data from a real system
- [ ] It handles the case where the model isn't sure
- [ ] Hard rules run before the model, in code
- [ ] Every decision is logged
- [ ] I have an eval score across 20+ real cases
- [ ] Someone else could run it from my README

**That is the technical floor for this job.** Not a computer science degree. Not LeetCode. This.

---

## A note on how long this actually takes

The six sessions are roughly 10–12 hours of focused work. **Budget 25–30.** You will lose an hour to an install problem. You will lose an afternoon to something that turns out to be a typo. Everyone does — that isn't the beginner tax, that's the job.

The people who get through this aren't the ones who find it easy. They're the ones who expected it to be annoying.

---

**Next:** `13-evals-and-testing.md` to go deeper on Session 6, or `examples/` to see a finished audit.
