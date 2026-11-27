# Altitude ladders

Each rung answers "and then what is this for?" Execute the highest rung you can reach **and** verify. Rung 3 usually means redesigning the process the task belongs to and running it beside the old one (shadow mode).

## Software

| Rung | Reliability | Performance | Feature |
|---|---|---|---|
| 0 | Fix this crash | Speed up this endpoint | Build this screen |
| 1 | Fix this crash class everywhere it occurs | Hit a p95 budget on every hot path | The screen moves the metric it exists for |
| 2 | Keep the app crash-free: triage, repro, fix, verify on every OS | Perf budget enforced in CI, regressions blocked | Instrumented, A/B ready, with a rollback |
| 3 | (skill extrapolation) Crash pipeline that fetches reports, maps versions to commits, reproduces on real machines and opens fix PRs | Continuous profiling that finds the next hot path by itself | A feedback loop that proposes the next iteration from usage data |

What the article's "keep our apps crash-free" goal (rung 2 here) needed, set up by the human first: crash reports Claude can easily fetch, app versions mapped to git commits, and access to Windows, macOS and Linux machines to reproduce and verify fixes. Expect to build plumbing like that; it's the durable part.

Everything in these tables except the crash and QBR examples is this skill's own extrapolation.

## Business

| Rung | QBR (article example) | Pricing | Hiring |
|---|---|---|---|
| 0 | Fill in the template numbers | Make a pricing page | Write a job description |
| 1 | What changed this quarter, why, and what to do about it | Price that matches willingness to pay, by segment | The role that removes the team's real bottleneck |
| 2 | The 3 most urgent decisions, with directions and for/against | Pricing experiment design with guardrails | Scorecard, work-sample test and loop that predict performance |
| 3 | A better system than a quarterly deck for catching problems early and moving money and people to the right places, shown on the company's history to have caught things sooner, run in parallel for a quarter | Continuous price discovery from usage and churn data | A pipeline that measures which signals predicted good hires |

## Research and writing

| Rung | Literature review | Blog post | Report |
|---|---|---|---|
| 0 | Summarize these papers | Write a post about X | Write up the findings |
| 1 | What the field actually knows, and how strongly | The post changes what readers do | The reader can act on it without asking you |
| 2 | The open question worth attacking, with a method | Original data or a demo nobody else has | Decisions with confidence levels and what would change them |
| 3 | Run the first experiment | A living resource that updates itself | The analysis rerunnable on next month's data |

## Personal and ops

| Rung | Inbox | Travel | Finances |
|---|---|---|---|
| 0 | Reply to this email | Book a flight | Categorize transactions |
| 1 | Clear the inbox | The trip achieves its purpose | Know where the money goes |
| 2 | Only decisions reach me | Itinerary with fallbacks for each failure point | Decisions: what to cut, move, renegotiate |
| 3 | Triage rules and drafts that run without me | Standing preferences any future booking uses | A monthly routine that flags drift |

## Picking the rung

- No access to the data the rung needs → that rung is "not yet". Name the access in the report.
- No judge can reach it → "not yet". A rung-3 process redesign needs a historical backtest or a shadow run as its judge; a shadow run that finishes next quarter counts once it's built and started.
- Creative work → stay near the asked rung and spend the ambition on Depth and Range.
- A rung that needs an outward action (send, publish, deploy, spend) → build it fully, stop before the action, ask.
