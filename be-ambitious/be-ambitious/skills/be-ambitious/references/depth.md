# Depth: raw material and instruments

Models tend to switch vocabulary when told to "act like a professional" without switching methods (article). Depth means switching the **method**: the raw input, the instrument and the standard of proof. Use this table to check yourself at depth question 2 and 3.

| Domain | Digested input (avoid) | Raw material | Instruments | Expert's standard of proof |
|---|---|---|---|---|
| Product analytics | Dashboard screenshots, summary stats | Event logs, raw DB export | DuckDB/SQL, survival analysis, cohort models, causal inference (diff-in-diff, synthetic control) | Holds on held-out time periods |
| Churn | "Top reasons" survey summary | Per-user event streams, billing events, support tickets | Hazard models, gradient boosting with SHAP, simulation of the customer base | Earliest signal predicts unseen months |
| Performance | "It feels slow" | Traces, flame graphs, HAR files | Profilers, `perf`, Lighthouse, WebPageTest, load generators (k6) | Repeatable benchmark, p50/p95/p99 vs budget |
| Reliability | Bug titles | Crash dumps, stack traces, symbolicated reports | Debuggers, sanitizers, fuzzers, reproduction on real OS images | Repro script fails before fix, passes after, on every OS |
| Security | Scanner summary | Source, binaries, traffic | Static analysis, fuzzing, threat modeling (STRIDE), proof-of-concept | A working repro, or a reasoned argument why none exists |
| Finance | Pitch deck numbers | Ledgers, bank exports, filings (10-K, notes) | Three-statement model, cohort unit economics, Monte Carlo | Ties out to cash; sensitivity table |
| Market research | Articles about the market | Filings, pricing pages over time (Wayback), job posts, app reviews, public datasets | Scraping, bottom-up TAM, text clustering | Bottom-up and top-down agree within a range |
| Writing | An outline | Interviews, primary sources, the data itself | Reverse outlining, readability tests, fact-checking against sources | Every claim traces to a source; a cold reader gets the point |
| Design | A description of the brand | Real user sessions, competitor screens, usage data | Figma, prototyping in code, usability tests, Blender for spatial work | Users complete the task; screenshot matches spec |
| Presentations | Bullet lists | The numbers and the decisions | Information design (one idea per slide), charts from data, rehearsal timing | A cold reader states the decision after one pass |
| Science/math | Abstracts | Papers in full, datasets, code | Simulations, proof assistants (Lean), CAS, statistical tests | Reproduces published results first |
| Music/video | A mood board | Stems, footage, reference tracks | DAW, loudness metering, edit decision lists, color scopes | Meets loudness/broadcast spec; A/B against reference |

## Depth moves to plan in every run

- **Same instruments as the best.** If the output is about to be a markdown table, ask whether the best person would build a database, a model or a simulation instead.
- **Unreasonable goal, called reasonable.** Need 5 s instead of 10 s? Ask for 200 ms. If it seems impossible, it's solvable; keep going.
- **Challenge a belief adversarially.** Write the belief down, then try to reproduce it from raw data. Report whether it survived.
- **Produce new knowledge.** Something the field's experts didn't know: an earlier signal, an unnamed cause. Article example: a simulation of the customers that reproduces the last year from logs, then the earliest unknown churn signal, shown to predict on data it hasn't seen.
- **Outside judge.** Never your own opinion of your output. See `judges.md`.

## The meta-prompt (for `rewrite` mode and for yourself)

The article's meta-prompt, lightly reformatted:

> I want a deeper version of this task, not a bigger one. Before rewriting it: (1) say what a top professional in this field would do here that I'm not asking for; (2) name the rawest material they would start from instead of what has already been digested for me; (3) name the specific methods and tools they would use; (4) say what, other than you or me, would show the result is right. Then rewrite my prompt to ask for exactly that.
