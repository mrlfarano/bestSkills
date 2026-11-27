# Compare Fable 5.1 and GPT-6 Astra on your work

This is a pack-recommended worksheet, not a published benchmark or a claim about either model. Use it to test whether the setup advice improves your actual results.

## Set up the comparison

Choose three to five representative tasks: a scoped bug fix, a multi-file feature, a root-cause investigation, a source-based brief, or a finished document. Use the same starting files, input sources, desired outcome, and acceptance checks for both models. Run coding tasks in separate clean worktrees or copies to prevent one run's changes from affecting the other.

Record model-specific tuning rather than assuming identical prompts are the only fair comparison. Keep the goal and boundaries fixed. To measure a snippet's effect, compare the same model with and without that snippet while holding other settings constant.

Use fresh sessions. Record context supplied, available tools, subagent settings, and network access. Start at each model's default effort; test another setting where useful. Effort names are not equivalent compute budgets. If practical, repeat each condition three times and alternate run order. Keep failed and blocked runs in the results.

## Task definition

| Field | Record before running |
|---|---|
| Task ID and outcome | |
| Starting commit / input snapshot | |
| Exact prompt and instruction-file versions | |
| Required behavior and acceptance checks | |
| Out-of-scope changes / approval boundaries | |
| Maximum elapsed time and spending or usage budget | |

## Run record

| Field | Fable run | Astra run |
|---|---|---|
| Date and run number | | |
| Exact model ID / snapshot if exposed | | |
| App or CLI version, subscription plan | | |
| Effort and speed setting | | |
| Tools, source access, context, subagent models | | |
| Prompt/template changes from baseline | | |
| Elapsed time | | |
| User interventions: count and reason | | |
| Acceptance checks passed / failed / unavailable | | |
| Unrequested changes or unsupported claims | | |
| Usage before and after, including other concurrent use | | |
| Credits or API cost, only if directly observable | | |
| Outcome: completed / partial / blocked / failed | | |
| Artifact, diff, logs, and verification evidence | | |

## Decide from the results

Compare acceptance success first, then intervention burden, time, and observed usage. A fast incomplete result is not a success. Keep quality scoring tied to the prewritten criteria; for subjective writing quality, review outputs without model labels where possible.

Report the range across repeated runs. Note confounders such as rate limits, different tools, cache state, or safety routing. Do not convert API token prices into subscription messages or assume a context-window advantage guarantees success. If usage cannot be attributed to a run, record it as unavailable.

Write a narrow conclusion: “For these tasks, on these versions and settings, setup A passed X/Y checks with Z interventions.” Choose a default for that workload and retain the other model for cases where the evidence supports it.
