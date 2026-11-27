# Outside judges

The article: don't ask the model to judge itself; insist on outside validation, ideally a tool the model can run for immediate feedback (it expects this to be solved eventually as models improve, but not yet). Every "it's better" needs something else to say so. *(skill)* Build the judge **before** the work and record a baseline.

A good judge:

- **Can fail.** If you can't imagine it failing, it isn't judging.
- **Is runnable.** One command, repeatable.
- **Was fixed before you saw the output.** Rubrics written after the fact bend toward what you made.
- **Measures the target**, not a proxy you find easier.
- **Is independent of the author.** The test set, profiles, rubric or reference is made by a different agent or source and kept from whoever does the work. If the author writes both the test and the answer, it's grading itself.

| Work | Judge |
|---|---|
| Code change | Test suite (add a failing test first), type checker, linter, CI |
| Bug fix | Repro script that fails before and passes after, on every OS/browser affected |
| Performance | Benchmark harness with fixed inputs on dedicated or pinned hardware; p50/p95/p99 vs budget over enough runs for the percentile to mean something (50+ for p95); gate regressions with a significance test (Mann-Whitney or bootstrap CI), not a raw % change |
| Data claim | Held-out data (a time period or cohort the analysis never saw) |
| Model/prediction | Backtest on history; precision/recall on unseen data vs a naive baseline |
| Process redesign | Backtest on the company's history ("would it have caught X sooner?") + shadow run beside the old process |
| UI/design | Rendered screenshot vs reference, accessibility checker, a usability task with a real person, `detect` skill for slop |
| Writing | Fact-check every claim against its source; a fresh subagent with no context answers "what's the main point and what should I do?" and you compare with your intent |
| Deck | Cold reader states the decision after one pass; timing rehearsal fits the slot |
| Math/proof | Proof assistant, CAS, numeric check on many random cases |
| Research summary | Spot-check N claims against the primary source; count misattributions |
| Finance model | Ties to bank/ledger cash; sensitivity table doesn't flip the decision unexpectedly |
| Anything | The user, or the person the work is for. Ask for the five-minute review rather than the polish. |

## Second-model judge (use only when nothing runnable exists)

- Fresh subagent, no access to your reasoning, only the artifact and a rubric written before execution.
- Ask for scores with quoted evidence and the single biggest weakness.
- Treat agreement as weak evidence and disagreement as strong.

## Reporting

Always report: baseline → result → target, the command to rerun it, and every failure, including ones you didn't fix.
