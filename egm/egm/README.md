# EGM Lite

A lean take on Google's [Elephant-Goldfish Model](https://github.com/google/elephant-goldfish-model)
for spec-driven development with Claude Code.

- 🐘 **Elephant**: your main session. It knows everything, drafts the spec, and
  triages review findings.
- 🐠 **Goldfish**: reviewer agents with zero context. They read only the spec
  and the code, so they catch what the backstory hides.
- 🧑‍💻 **Human**: makes only the calls an agent shouldn't (scope, value
  trade-offs, security posture, irreversible choices), and audits the rest
  afterwards in the decision ledger instead of approving each step.

## Flow

```
/egm-lite:spec <idea>
   │  gather context from repo · ≤1 message of ≤3 blocking questions (with defaults)
   ▼
docs/specs/<feature>.md  (whole spec, one pass)
   │  automatic
   ▼
/egm-lite:review ──► 4 Goldfish in parallel ──► Elephant triage: FIX · REJECT · ESCALATE
   ▲                                                   │
   └──── re-run only failing reviewers (≤3 rounds) ◄───┘
   ▼
<feature>.review.md log  +  one question to you, only if something was escalated
```

Later, `/egm-lite:drift` checks specs against the code.

## Install (Claude Code)

Unzip anywhere, then install it permanently (point at the unzipped folder,
the one containing `.claude-plugin/`):

```sh
claude plugin marketplace add /path/to/egm-lite
claude plugin install egm-lite@egm-lite
```

Restart Claude Code after installing. Keep the folder where it is: the
marketplace is read from that path.

Or try it for one session without installing, straight from the zip:

```sh
claude --plugin-dir /path/to/egm-lite.zip
```

Requires Claude Code 2.1.271+ (reviewers use `omitClaudeMd` so they don't
inherit your project instructions). Check with `claude --version`.

## Commands

| Command | What it does |
|---------|--------------|
| `/egm-lite:spec <idea or notes path>` | Drafts the full spec from repo context, then runs the review automatically. Say "run autonomously" to skip even the blocking questions. |
| `/egm-lite:review <spec path> [rounds=N]` | Runs the Goldfish swarm, applies fixes, loops until no Blocker/Major findings remain, and escalates only human calls. |
| `/egm-lite:drift [folder]` | One agent per spec compares spec to code; writes `DRIFT_REPORT.md`. |

## Reviewers

| Agent | Lens |
|-------|------|
| `zoom-out` | Root problem, YAGNI, missed reuse, wrong layer |
| `critic` | Unbacked assumptions, failure modes, security, rollout, alternatives, contradictions |
| `fresh-reader` | Undefined terms, assumed knowledge, vague or ambiguous wording |
| `implementer` | Decisions left to the implementer, file paths and APIs that don't exist, test plan |

All are read-only (`Read`, `Grep`, `Glob`), return at most 10 findings in one
shared format, and end with `VERDICT: pass | fail`.

## What changed from the original

| Original EGM | EGM Lite |
|--------------|----------|
| 7 skills (brainstorm, draft, review, review-loop, resolve, drift, bootstrap) | 3 skills: spec, review, drift |
| Multi-turn brainstorm + section-by-section approval gates | Spec drafted in one pass; at most one round of blocking questions |
| 5 sequential review stages with a human checkpoint after each | One parallel round of 4 reviewers per loop |
| 9 personas + synthesizer + 5 standards files | 4 personas with their standard built in |
| Human approves each fix (auto-accept / item-by-item breakdown) | Elephant fixes or rejects with evidence; escalates only value calls |
| Human-gated re-review loop | Auto-loop, only failing reviewers re-run, capped at 3 rounds |
| Codebase bootstrap docs generator | Dropped |

The core idea is kept: zero-context reviewers, an Elephant that defends or
fixes with evidence, a spec template with alternatives, risks, and a
zero-decision implementation plan, and drift detection.

## License

Apache 2.0. Derived from [google/elephant-goldfish-model](https://github.com/google/elephant-goldfish-model)
(Copyright Google LLC, Apache 2.0).
