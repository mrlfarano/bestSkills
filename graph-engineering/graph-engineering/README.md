# Graph Engineering — Verification Skills

The skills named in the video, lifted out of the working projects they were built in and
generalised so they run on any stack. Folders are numbered to match the video's three
kinds of verification skill.

**[VERIFICATION-SETUP-GUIDE.md](VERIFICATION-SETUP-GUIDE.md)** is the companion. It opens
with a router: a ten-minute path if you just want verification running, and the full
build if you want your own skills. It covers the loading model, the three kinds, the
Skill Creator prompts, the model choice that decides whether any of it is worth running,
and how to test a review skill against planted bugs.

---

## What's here

### `skills/1-standalone/` — you run it, on purpose

| Skill | What it does |
|---|---|
| `verify-feature` | Checks the finished feature against **what was actually asked for** — dropped requirements, near-miss substitutions, features nobody asked for. Verdict per requirement, backed by evidence. Does not fix anything until you pick what to fix. |
| `spec-extract` | The other end of the same problem: pulls the requirements **out** of a conversation, ticket or thread and writes them to the project's spec file as numbered, falsifiable claims — each tagged `stated` / `implied` / `assumed`, with the assumptions read back to you before anything is written. |

`verify-feature` is the "did we build the right thing" check, not the "is the code good"
check. It's the one that matters most in a graph, because each node only ever sees its own
slice and has no way to know it drifted.

`spec-extract` exists because both `design-check` and `verify-feature` are only as good as
the contract they measure against, and in most branches that contract is a chat log. It
produces the `design.md` the chain keeps skipping — and stable requirement IDs, which is
what makes two reviews weeks apart comparable.

### `skills/2-embedded/` — fires on its own, mid-workflow

| Skill | What it does |
|---|---|
| `feature-verify` | Browser-verifies a just-finished feature using **chrome-headless-shell** instead of full Chrome. Proves the feature works *and* that it didn't break the routes that depend on the changed files. Ships with a blast-radius script and a throwaway Puppeteer harness. Reports only — never edits app code. |
| `second-opinion` | Spawns a **fresh subagent** that cannot see your reasoning, hands it the spec and the diff, then triages what comes back. On Claude Code, `scripts/second-opinion.sh` can run that reviewer via `claude -p` with Read, Grep, and Glob only. |

`feature-verify` and `verify-feature` have annoyingly similar names. The difference:
`feature-verify` drives a browser and asks *does it work*. `verify-feature` reads the
spec and asks *is it what we agreed to build*. They are complementary; nothing stops you
running both.

### `skills/3-chain/` — one orchestrator over six angles

| Skill | Lane |
|---|---|
| `review-router` | **The entry point.** Reads the diff's shape and blast radius, maps the evidence to lanes, shows you the plan and its cost, then runs *only* those lanes — and hands off to `full-review` when four or more come out. Performs no review itself. |
| `full-review` | **The orchestrator.** Spawns one agent per skill below, all in parallel, then dedupes and re-ranks their findings into a single report. Performs no review itself. |
| `build-check` | Types, lint, tests, build — discovered from your manifest and CI config, not assumed. Objective. Run first: reviewing code that doesn't compile is wasted work. |
| `design-check` | Implementation vs `design.md`, as a requirement-by-requirement traceability table. |
| `code-audit` | Correctness, concurrency and lifecycle, type holes, error handling, contract breaks. |
| `security-audit` | Attacker-controlled input traced to a dangerous sink. |
| `a11y-audit` | WCAG 2.2 AA — every finding names the user it locks out. |
| `perf-audit` | Data access (N+1, waterfalls), caching, payload size, compute cost — only where the cost is user-visible. |

`review-router` is the answer to the cost warning further down. Running the full sweep on a
four-line diff costs more than the change did and returns nothing from four of the five
lanes, which is how people learn to stop running reviews at all. Route by default; reach
for `full-review` when you actually want everything.

`_support/review/CONVENTIONS.md` is **required** by all eight. It defines stack
detection, the installed-version rule, scope resolution, severity, the false-positive
gate, and the output contract that lets `full-review` merge parallel reports. Without it
at the expected path the chain degrades badly — each agent invents its own severity scale
and the merge is garbage.

### `evals/` — test the reviewers themselves

Not a skill. The harness for §15 of the guide, which says don't trust a review skill you
haven't tested and then leaves you to build the test.

`plant.py` applies a pack of known defects to a clean repo on a scratch branch and writes
the answer key to `~/.claude/evals/`, **outside the working tree** — a review that finds the
planted bugs by reading the list of planted bugs tells you nothing. You run the skill under
test, then `score.py` parses the reports and gives you recall automatically. Precision it
will not guess at: unplanted findings land in a triage file for you to mark `real` or
`noise`, and until you do, precision reads `pending` rather than resolving in the skill's
favour.

Ships with a six-defect example pack across four lanes and a small fixture repo to run the
whole loop against without touching a real project. Python 3.8+, stdlib only.

See [`evals/README.md`](evals/README.md), and [`evals/bug-catalog.md`](evals/bug-catalog.md)
for what's worth planting — including the traps, which are correct code that pattern-matches
as a defect and test whether your false-positive gate is real.

---

## Install

Skills go in `.claude/skills/<name>/` — one folder per skill, flat, no numbered
parents. The numbered folders here are for organising this reference copy only.

**Project scope** (this repo only — start here):

```bash
cd /path/to/your/project
mkdir -p .claude/skills .claude/review

# point this at wherever you unpacked this bundle
GE=/path/to/graph-engineering/skills

# pick what you want
cp -R "$GE/1-standalone/verify-feature"   .claude/skills/
cp -R "$GE/1-standalone/spec-extract"     .claude/skills/
cp -R "$GE/2-embedded/feature-verify"     .claude/skills/
cp -R "$GE/2-embedded/second-opinion"     .claude/skills/

# the chain — copy all eight together, they're one unit
cp -R "$GE/3-chain/"{review-router,full-review,build-check,design-check,code-audit,security-audit,a11y-audit,perf-audit} .claude/skills/
cp "$GE/3-chain/_support/review/CONVENTIONS.md" .claude/review/CONVENTIONS.md

chmod +x .claude/skills/*/scripts/*.sh 2>/dev/null
```

**User scope** (every project) — same thing, into `~/.claude/skills/` instead. Note that
the chain skills reference `.claude/review/CONVENTIONS.md` as a *project-relative* path,
so if you install those globally you still need `CONVENTIONS.md` in each project.

Then restart Claude Code and check `/help` to confirm the skill names show up.

---

## Tuning them to your project

The skills are stack-agnostic. Each one detects the ecosystem from your manifest and
lockfile at runtime, discovers your real commands from `package.json` / `Makefile` /
`pyproject.toml` / CI config rather than assuming them, and — this is the important part
— verifies any claim about a library against the **installed source** instead of from
memory. That last rule (`CONVENTIONS.md` §2) is what stops a reviewer confidently
flagging correct code because your framework version postdates its training data.

So they run as-is. Four things are still worth doing:

- **Put your commands in `CLAUDE.md`.** Discovery works, but writing them down removes the
  guesswork — and in a graph that discovery cost is paid once per node.
- **Warn about anything that generates false positives.** One paragraph naming a
  fast-moving dependency and telling reviewers to check the installed source kills an
  entire category of noise across every agent. See §12 of the guide.
- **Add a `design.md`** if you want `design-check` to do anything. Without a spec it halts
  by design, and `full-review` skips it and notes the absence.
- **Drop the lanes that don't apply.** `a11y-audit` has nothing to say about a CLI or a
  backend service; `full-review` skips it when there's no UI, but you may as well not
  install it.

Tighten from there. The most valuable project-specific edits are usually thresholds and
conventions, not stack facts — your severity bar for a given class of bug, the tables that
carry sensitive data, the routes that must never be unauthenticated.

**One honest exception.** `feature-verify` drives a browser, so it is JS/TS-web by nature.
Its `blast_radius.py` recognises Next.js (app and pages router), SvelteKit, Remix, and
generic SPA entrypoints; on anything else it still walks the import graph but won't infer
route URLs, and you supply the regression targets yourself. Its harness assumes a dev
server and `puppeteer-core`. Everything in `3-chain/` and `verify-feature` is genuinely
language-agnostic.

---

## Cost warning

The video says this and it's worth repeating: `full-review` spawns up to five agents that
each read a real amount of code. **Do not run graphs on API pricing.** On a subscription
you will hit limits much sooner than usual. For a small change, `code-audit` alone is
almost always the right call — which is exactly the decision `review-router` makes for you,
and why it's the better default entry point.

`second-opinion` is a fresh process with no prompt-cache reuse — roughly $0.20–$1.00 per
run depending on model and diff size.

---

## Not copied

Also present in the source projects but not named in the video, so left out:
`playwright-e2e`, `stripe-webhook-dev`, `frontend-design` — all three are tied to one
specific app rather than generally useful.

The video also mentions Cursor's **thermonuclear code review** and Claude Code's
built-in review skills. Those aren't ours to copy — the built-ins live inside the
product, which is exactly why the video points out you can't make a pre-installed skill
fire automatically.
