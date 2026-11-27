---
name: be-ambitious
description: Runs a task with Felix Rieseberg's "How to be more ambitious" method (Altitude, Depth, Range) and then does the work that way. Climbs to the goal behind the task, redoes it the way a top professional would, brings in other fields as a crew doing real field work, sets a hard target with an outside judge built first, then executes, validates and leaves a durable workflow. Use when the user explicitly asks for more ambition on a task ("be ambitious", "go deeper", "go beyond", "10x this", "think bigger", "what would the best in the world do") or invokes /be-ambitious. Do not use for ordinary reviews, analyses, decks or fixes unless the user asks for the ambitious version; at most offer it in one line. Modes are /be-ambitious [task], /be-ambitious rewrite [prompt], /be-ambitious audit.
argument-hint: "[task] | rewrite [prompt] | audit"
---

# Be ambitious

One task in → the work done at the altitude, depth and range the best person alive would bring to it, checked by something other than you, plus the setup that makes the next run need less of the human.

Source: Felix Rieseberg, *How to be more ambitious: A tutorial for humans with models* (13 Oct 2026), https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/. Notes, and a list of what this skill adds to the article, are in `references/source-notes.md`. The article coaches humans who prompt models. This skill turns it around: **you are the model and you also hold the pen**, so you apply each technique to yourself and then do the work. Rules marked *(skill)* are this skill's additions, not the article's.

| Axis | Question | Timid | Ambitious (article examples) |
|---|---|---|---|
| Speed | Same work, faster? | — | Assumed. Not this skill's job. |
| **Altitude** | What should happen *after* this? | Fix this crash | Keep the apps crash-free |
| **Depth** | How would the best in the field do it? | A markdown table | Databases and statistical models on the raw data |
| **Range** | Which other fields have something to say? | One analyst | Analyst, journalist, editor, plus a red team of short seller and forensic accountant, each doing their real work |

## Ground rules

1. **Deeper, not bigger.** Ambition means a better outcome, not more pages, files, seats or features. If anything can be cut without losing value, cut it.
2. **The literal ask is the floor** *(skill)*. Always deliver what was asked, in the form asked, as well as anything you climbed to. Never swap their deliverable for yours without saying so.
3. **Do it, don't describe it.** The output is work: data pulled, models fit, code run, prototypes built, judges passed. A list of "ambitious ideas you could try" fails this skill. Exception: when the user is brainstorming or asked for ideas, ideas are the deliverable; make each one deeper (its method, raw material and judge) instead of executing it.
4. **Activities, not costumes.** No role-play ("as a short seller, I think…"). Do what that person does: pull the filings, rebuild the numbers, look for the gap between story and cash.
5. **You don't grade yourself.** The article: don't ask the model to judge itself; insist on outside validation, ideally a tool the model can run. That includes the audit in step 7. See `references/judges.md`.
6. **Hard to reverse or outward-facing still needs a yes** *(skill)*. Never push, send, publish, deploy, spend, delete, schedule, or edit CLAUDE.md/AGENTS.md without confirmation. Install software only into a scratch environment (venv, npx, temp dir); ask before system-wide installs, changes to the project's dependencies, new connectors or credentials. Security work only on systems the user owns, in a local or sandboxed copy. Running a new process beside the old one (shadow mode) is the ambitious move that needs no permission.

## 0. Pick the tier, and say it in one line

| Tier | When | What runs |
|---|---|---|
| **Skip** | Factual question, typo, one-line fix, pure speed task, or the user said "just", "only", "quick" or "exactly" | Answer directly, with none of this skill's vocabulary in the reply. Offer a bigger version in one plain line only if there's a real one; don't invent an upgrade. |
| **Light** | Medium task, or the skill triggered by a phrase rather than `/be-ambitious` | Steps 1–4 as a short note in your reply (no brief file), 2–3 seats run inline by you, one runnable judge, step 8 only if it takes minutes. |
| **Full** | `/be-ambitious` on a multi-hour or high-stakes task, or the user says "go big" | Every step. Seats as parallel subagents. Never more than 6 subagents without asking. |

**Missing prerequisites.** The article says every kind of ambition needs the model to have a computer, the ability to install software and access to the relevant data. When some of that is missing, do the highest rung the available access supports, and put the missing access at the top of the report as what unlocks the next rung.

**If you're running as a subagent**, you can't ask the user anything and may not be able to spawn agents. Make every escalation decision yourself, keep the literal ask as the floor, run seats inline, don't install software or request credentials, skip anything outward-facing, and wherever a step says "ask the user" or "use the user as judge", record it under Next rung. Return the deliverable, the judge results and the next rungs.

## 1. Climb (Altitude)

Ask what you want to happen next: the goal beyond the goal. Write an **altitude ladder** of at least three rungs, each answering "and then what is this for?" (the article's QBR example):

```
Rung 0 (asked):    Fill in the QBR template numbers
Rung 1 (outcome):  Tell leadership what changed this quarter, why, and what to do about it
Rung 2 (decision): The three most urgent decisions, each with directions and for/against arguments
Rung 3 (process):  A better way than a quarterly deck to catch problems early and move money and people to the right places, shown on the company's history to have caught things sooner, run beside the current process for a quarter
```

Pick the rung you will **execute**:

- As high as the data and access you have (or can get this session) allow, and as high as a judge can reach. A rung whose judge only finishes later (like a quarter-long shadow run) counts if you build the judge and start it.
- Altitude works best for ultimate outcomes (reliability, revenue, decisions, risk) and less well for creative work. For creative work, spend the ambition on Depth and Range and stay near the asked rung.
- Hint you should climb: the user would otherwise schedule meetings about this work.
- "Go make money" doesn't work for most businesses by itself yet, though models handle higher abstraction as they improve. Name the top rung, execute the highest concrete one, and note that the top rung is worth retrying later.

More ladders by domain: `references/altitude.md` *(skill)*.

## 2. Go deeper (Depth)

Answer the article's four depth questions in writing, specifically for this task, naming real tools, datasets and people:

1. What would a top professional in this field do **here** that the user isn't asking for?
2. What's the **rawest material** they'd start from, instead of what's already been digested (logs, not dashboards; source, not docs; filings, not articles; recordings, not summaries)?
3. What **specific methods and tools** would they use? Models tend to change vocabulary, not method, when told to act professional. If you're about to make a markdown table, would they build a database, a statistical model, a profiler, a simulator?
4. What, **other than you or the user**, would show the result is right? This becomes the judge in step 4.

Then plan two more depth moves:

- **Challenge what you know.** Name the belief the task (or the user's framing) rests on, and plan to reproduce it from raw data. "We believe churn is an onboarding problem. Try to reproduce that from the raw data."
- **Produce new knowledge.** Once you're deep in the data, look for a blind spot an expert would learn from. Article example: build a simulation of the customers that reproduces the last year from logs, then find the earliest churn signal nobody knows about yet, and show that signal predicts on data it hasn't seen.

Instruments by domain: `references/depth.md` *(skill)*.

## 3. Assemble the crew (Range)

1. **Raise the stakes to find the crew** (article): "This needs to be amazing, otherwise aliens will blow up Earth. What team would humanity put together?"
2. **Nouns to verbs** (*The Art of Innovation*). A QBR isn't "a deck"; it's getting busy people to believe a story about cause and effect, and to decide under uncertainty, in 30 minutes.
3. **Each verb points at fields.** "Believe a story" → journalism. "Cause and effect" → econometrics. "Decide under uncertainty" → decision analysis. "In 30 minutes" → editing.
4. **Pick the seats the verbs call for.** The article's deck crew is analyst, journalist and editor, plus a motion and audio designer if it's presented, and possibly a red team (short seller, forensic accountant). *(skill)* Include a red-team seat by default, and look for one unexpected field, the "that's odd, but…" pick. The article finds the most magic here, and says it takes creativity: ideas often come from seeing what others did (a colleague rendering interiors in Blender led Felix to think of 3D for his homepage).
5. For each seat write **one concrete activity** and **the artifact it produces**. Not "review as a journalist" but "find the single most surprising true number and write the headline and lede around it."

Crew catalog and verb-to-field map: `references/range.md` *(skill)*.

## 4. Set the bar and the judge

- **Unreasonable target, called reasonable.** The article: need your site to load in 5 s instead of 10 s? Ask for 200 ms. Turn every soft goal into a specific, hard number (specific hard goals beat "do your best"), and pair it with a tight deadline where one makes sense. When the target feels impossible, it's solvable; keep going (see "When it feels impossible").
- **Existence proof** *(skill, from the Bannister example)*. A short search for someone who has done something like it. Use it to set the target, never as a reason to stop.
- **Build the judge before the work** *(skill, from the article's outside judge)*. Turn depth question 4 into something you can **run** that **can fail**: a test suite, a benchmark harness, a repro on real OSes, held-out data, a type checker, a rendered screenshot against a reference, or the real user. A second model counts only when nothing runnable exists, and only with a rubric written before you see the output. Run it once now for a baseline. Catalog: `references/judges.md`.
- **Equip yourself.** List what the rung needs that you don't have (data access, software, machines or VMs, credentials). Get what you safely can now. Ask the user once, in one message, for what only they can give, and keep working on the rest.

- **Guardrails.** List what must not get worse while chasing the target (features that must keep working, memory, legal or compliance limits, the user's voice). These become part of the judge.

**Rewrite mode ends here.** Return the deeper prompt first, then a compact "why" underneath, short enough to read in two minutes:

```markdown
**Deeper prompt (ready to paste):**
> I want a deeper version of this task, not a bigger one. … (self-contained: the outcome, the numeric target and deadline, the raw material to get, with a fallback if it isn't available, the methods, each crew activity, the belief to test, the guardrails, the judge with its baseline, and the report it should return)

**Why this version**
- Ladder: rung 0 → 1 → 2 → 3 (executing N, because …)
- Depth: what a top professional would add, in one line each for the four questions
- Crew: seat — activity → artifact (one line each)
```

Checks before returning it *(skill, from cross-validation)*:
- **The target is a number**, never "a budget" or "fast". If you don't know the baseline, set the number anyway and say what it assumes.
- **The prompt works for someone with only the one-line ask.** For every raw source it names, say what to ask for and what to do without it.
- **Every seat changes the work.** If the obvious field would produce that artifact anyway, drop the seat.
- **The judge is independent of the author.** Whatever the judge tests against (profiles, held-out data, rubric, reference) is built by a different agent or source than the one producing the work, and kept from it. Add one real-world outcome target the run sets up but can't measure itself (e.g. first-screen pass rate in 30 days).
- **The work is in priority order.** Critical path first (judge and baseline → attribution → top fixes → durable check), then extras marked "if time allows" with a fixed budget, so a deadline cuts the extras and not the core.

## 5. Show the brief, then go

Write the **ambition brief** (same fields as the rewrite shape, plus the raw material sources and the baseline judge result). In a Full run, save it to the scratchpad; write it into the user's project (`.ambition/<slug>.md`) only if they ask or that folder already exists. Show the user a short version (asked rung, executed rung, target, crew, judge) and **start working in the same turn**. Wait for a yes first only if the executed rung replaces their deliverable, needs something only they can provide, or touches anything outward-facing.

## 6. Execute

- **Go to the raw material.** Pull the logs, the source, the full export, the original documents. Load them into something queryable (SQLite/DuckDB, a dataframe, a scratch repo) instead of reading samples by eye.
- **Run the crew.** Full: one subagent per seat in a single message, using the brief template in `references/range.md`, each producing its artifact with evidence. Use the Agent tool; a Workflow only if the user explicitly opted into Workflows (invoking this skill is not that opt-in). Light: run the seats yourself, one after another.
- **Use the real instruments** from step 2. If you catch yourself making a table where a model belongs, stop and build the model.
- **Attack the belief** with the raw data. Report what held and what broke.
- **Integrate.** You're the editor: reconcile the artifacts, let the red team cut what doesn't survive, and fold the rest into one deliverable that also contains the literal ask.

## 7. Judge, then push once more

- Run the judge. Report baseline → result → target, failures included.
- If you missed the target, make one more **real** iteration aimed at the biggest gap: change the method, not the polish.
- **Audit** (Full runs): give the deliverable and `references/audit.md` to a fresh subagent with no access to your reasoning, and have it score Altitude, Depth and Range with quoted evidence. Scores are judged against the tier and rung you chose; a Light run or creative task isn't expected to reach 2 on Altitude. Fix a low score only where that improves the deliverable, not to raise the number.

## 8. Make it durable (the goal beyond the goal)

The article: altitude is where you build workflows that take the human out of the loop, and that usually means changing the workflow first (its crash example needed easy crash-report fetching, app versions mapped to git commits, and Windows, macOS and Linux machines to reproduce and verify on). In a Full run, build at least one such piece:

- A script that fetches the raw data in one command.
- A mapping the next run needs (versions to commits, customer IDs to accounts).
- The judge saved as a runnable check (a test file, `make judge`, a CI job draft).
- **Offer** (don't create) a scheduled routine or `/loop` that reruns the analysis and flags changes.
- **Propose** (show, write only on a yes) a CLAUDE.md/AGENTS.md note telling future sessions about the new workflow.

## 9. Report

Lead with the result, then:

- **Asked vs. delivered:** the literal ask (done), plus what you climbed to.
- **Judge:** baseline → result vs. target, and how to rerun it.
- **What broke:** the belief you challenged and what the raw data said.
- **New knowledge:** what an expert would learn, with its evidence, or say plainly that you didn't find any.
- **Durable pieces:** what you built so next time takes less.
- **Next rung:** the highest rung not taken and exactly what it needs (access, data, a decision from the user).

## When it feels impossible

The article's self-efficacy hacks, plus two moves this skill adds, for when you're about to give up or lower the target:

- **Believe it's possible (Dantzig).** He solved two open statistics problems because he took them for homework. Make a real attempt before deciding anything about feasibility.
- **Watch someone else do it (Bannister).** The four-minute mile, then the sub-two-hour marathon where the runner-up also broke two hours. The existence proof from step 4 is your Bannister.
- **Permission to fail (*The Inner Game of Tennis*; Linux as "just a hobby").** You don't play your best when you're trying really, really hard. Build a cheap, throwaway version first.
- **Look past your discipline (Michelangelo, a sculptor who didn't want to paint the Sistine Chapel).** We trust ourselves only in narrow disciplines. If the field you're in says no, ask what a different field would do (step 3).
- *(skill)* **Name the wall.** Write the single assumption that makes it impossible ("we can't reproduce on Windows", "we don't have the raw data"), then attack it: install, request, simulate or route around it.
- *(skill)* **Keep going.** Lower the target only after two genuinely different methods have failed, and report both, plus what the third would be.

## Modes

- **`/be-ambitious [task]`**: Full or Light per step 0.
- **`/be-ambitious`** with no arguments: apply it to the task currently under way in the conversation.
- **`/be-ambitious rewrite [prompt]`**: steps 1–4, returned in the rewrite shape above. Nothing is executed, and the plan is the deliverable (ground rule 3 doesn't apply). An explicit `rewrite` overrides the Skip tier. In rewrite mode:
  - State your access assumptions next to the chosen rung.
  - Step 4's "now" actions become instructions inside the prompt: the next run records the baseline, and asks for access as "ask for X; if it's missing, do Y". Name existence proofs you already know; search only if it's quick.
  - Size the crew by the verbs, not the tier (usually 3–4 seats).
  - Put ground rule 6 inside the prompt (confirm before anything outward-facing).
  - Keep the deeper prompt under about 400 words.

**Shared definitions** *(skill)*:
- **Creative work** is work judged mainly by taste (art, fiction, a brand voice). Work judged by an outcome (hires made, decisions taken, ms saved) is an outcome task even when it involves writing, like a job post.
- **How unreasonable a target is:** far past the comfortable number (the article's example is 25× the stated need), but above any hard physical or platform floor. Where the floor can be measured (a hello-world app on the same runtime, a no-op request), measure it first and set the target relative to it, e.g. max(floor + margin, stretch number). Say which floor you used.
- **Deadlines** only where the work has a natural clock (a launch, a meeting, a hiring window). Don't invent one.
- **`/be-ambitious audit`**: a fresh subagent scores the work just done against `references/audit.md`; you then carry out the highest-value missing move.
