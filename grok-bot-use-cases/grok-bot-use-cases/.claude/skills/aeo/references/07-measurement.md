# Measurement — making the result testable

The purpose of this file is that "the product ranks better in AI search" becomes a claim someone can check.

## The measurement contract

1. A **frozen prompt set**, versioned, unchanged between baseline and re-measure.
2. **N≥3 runs per prompt per engine**, because outputs are non-deterministic.
3. **Fresh sessions, no personalization** — new chat, no memory, no prior context, logged-out where possible.
   A logged-in ChatGPT with memory enabled will happily recommend whatever you discussed yesterday.
4. **Report mean ± range**, and treat deltas inside the baseline range as noise.
5. **Record what was not measured.** Engines you couldn't query are `unmeasured`, not zero.

Breaking any of these makes the number decorative.

---

## Prompt set design

`scripts/promptset.py` builds a stratified set across nine intent tiers. The tier mix matters more than the raw
count — 60 well-distributed prompts beat 300 variations of the same question.

| Tier | Shape | Why it's in the set |
|---|---|---|
| `discovery` | "best feature flag tools" | Top-of-funnel; hardest to win; largest volume |
| `comparison` | "Acme Flags vs LaunchDarkly" | High intent; head-to-head framing |
| `alternatives` | "LaunchDarkly alternatives" | Competitor-displacement; easiest early win |
| `use_case` | "feature flags for a React team" | Fan-out qualifiers; best ROI for challengers |
| `objection` | "is Acme Flags secure enough for healthcare" | Where deals are lost inside the answer |
| `integration` | "feature flags that work with Datadog" | Long-tail, low competition, high intent |
| `pricing` | "how much does Acme Flags cost" | Frequently answered wrong; easy to fix |
| `migration` | "migrating from LaunchDarkly" | Very high intent, thin competition |
| `branded` | "what is Acme Flags" | Entity-resolution check; catches disambiguation failures |

**Include fan-out variants.** Since Google decomposes queries into sub-queries, add the qualifier-bearing
variants an engine would generate internally: by ICP, by constraint (self-hosted, HIPAA, on-prem), by scale, by
stack, by budget.

**Include a control group**: 5–10 prompts in the category where you'd *not* expect to appear. If those move too,
you're measuring engine drift, not your changes. This is the cheapest guard against fooling yourself and almost
nobody does it.

---

## Capture methods

### 1. API (preferred — reproducible, scriptable)

Where the user has keys, script the runs. Set temperature to 0 where the parameter exists (it reduces but does
not eliminate variance, since retrieval itself varies). Record the model version string with every run — model
updates are a major confound and you need to know when one happened mid-experiment.

Relevant surfaces: OpenAI (web-search-enabled models), Anthropic (web search tool), Perplexity (Sonar API),
Google (Gemini with search grounding). Consult each vendor's current docs for the exact call shape rather than
relying on a snippet here; these APIs change frequently.

### 2. WebSearch tool (available in this session)

A reasonable proxy for retrieval-grounded behavior, and it works with no keys. **Label it as a proxy in the
report** — it approximates what sources are retrievable for a query; it is not the engine's own ranking and
synthesis.

### 3. Manual capture

The user runs prompts in each engine's UI and pastes results. Slow but highest fidelity, and it's the only way
to measure some surfaces. Requirements: fresh/incognito session, memory off, consistent locale, and note the
date — engine behavior shifts week to week.

## Run file format

One JSON file per engine per run, in `aeo/runs/<engine>/run_<n>.json`:

```json
{
  "engine": "chatgpt",
  "run": 1,
  "captured_at": "2026-09-02T14:00:00Z",
  "model_version": "gpt-x-2026-08",
  "capture_method": "api",
  "responses": [
    {
      "prompt_id": "comparison_003",
      "prompt": "Acme Flags vs LaunchDarkly for self-hosted teams",
      "answer": "<full text of the answer>",
      "citations": [
        "https://example.com/compare/launchdarkly",
        "https://www.g2.com/compare/acme-flags-vs-launchdarkly"
      ]
    }
  ]
}
```

`scripts/score_runs.py` reads this shape directly.

---

## The metrics

Defined precisely so they're reproducible:

| Metric | Definition | What a low value means |
|---|---|---|
| **Presence rate** | % of prompts where the brand name appears anywhere in the answer | The model neither knows nor retrieves you |
| **Citation rate** | % of prompts where a domain you own appears in citations | Crawlability or chunk problem |
| **Recommendation rate** | % where the brand appears in the actual recommendation, not an aside or a competitor's comparison | You're known but not preferred |
| **Share of voice** | brand mentions ÷ total mentions across the competitor set | Relative position in the category |
| **Mean position** | average rank when listed among options | Ordering bias against you |
| **Sentiment** | positive / neutral / negative-or-caveated framing | Corpus contains unaddressed objections |
| **Own-domain citation share** | your domains ÷ all citations | How much of your visibility you control |
| **Competing sources** | ranked list of domains cited instead of you | **Your off-site target list** |

### Reading the metric combinations

This diagnostic table is the most useful thing in this file:

| Presence | Citation | Meaning | Fix |
|---|---|---|---|
| Low | Low | Invisible | Crawler access, JS rendering — check `aeo_audit.py` first |
| High | Low | Model knows you from training but doesn't retrieve you | Chunk architecture, freshness, indexation |
| Low | High | Retrieved but not synthesized into the answer | Passages aren't answering the question; rewrite answer-first |
| High | High, low recommendation | Known and retrieved, framed as an also-ran | Positioning, objection pages, off-site consensus |
| High everywhere, negative sentiment | — | Corpus has an unaddressed complaint | Find it in `competing_sources` and fix the underlying issue |

---

## Statistics without kidding yourself

- **Non-determinism is large.** Presence rate for a given prompt can swing 20–30 points between identical runs.
- **N≥3 minimum; N=5 for anything you'll report externally.** Report mean and min–max.
- **A delta inside the baseline range is noise.** Say so plainly rather than claiming a win.
- **Segment by tier.** Aggregate numbers hide the story: winning `alternatives` while losing `discovery` is
  normal, informative, and invisible in a single average.
- **Watch for model updates.** A version change invalidates before/after comparison. Record versions; if one
  changed mid-experiment, re-baseline.
- **The control group is your drift detector.** If control prompts moved as much as your target prompts, you
  measured the weather.

## Cadence and expected lag

| Timeframe | What to expect |
|---|---|
| 0–7 days | Crawler-access fixes can show up fast on retrieval-heavy surfaces (Perplexity first) |
| 1–4 weeks | Content restructuring appears as recrawl and reindex catch up |
| 1–3 months | Off-site consensus work begins to move presence and recommendation rate |
| 3–6 months | Training-data effects, if any, for newly published material |

Measure monthly. Weekly measurement mostly samples noise; quarterly is too slow to steer.

## Complementary signals (not substitutes)

- **Server logs**: AI crawler hit counts, status codes, and which paths get fetched. Rising bot traffic on new
  pages is the earliest available leading indicator.
- **Referral traffic**: `chatgpt.com`, `perplexity.ai`, `gemini.google.com`, `claude.ai` in analytics referrers.
  Low volume relative to search, typically higher intent. Set this up early so you have history.
- **Branded search volume**: rises when AI answers introduce people to the brand without a click.
- **Self-reported attribution**: adding "how did you hear about us?" with an AI-assistant option captures the
  zero-click discovery that analytics structurally cannot see.

## Report template

```markdown
## AEO measurement — <product>, <date>

Prompt set v<n> (<count> prompts, <tiers> tiers). N=<runs> runs per prompt per engine.
Engines measured: <list>. Unmeasured: <list, with reason>.
Capture method: <api|websearch-proxy|manual>. Model versions: <list>.

| Metric | Baseline (mean ± range) | After (mean ± range) | Delta | Verdict |
|---|---|---|---|---|
| Presence rate | 12% ± 8 | 34% ± 6 | +22pp | Significant — exceeds run range |
| Citation rate | 3% ± 3 | 21% ± 5 | +18pp | Significant |
| Recommendation rate | 5% ± 4 | 9% ± 7 | +4pp | Within noise |
| Share of voice | 4% | 14% | +10pp | Significant |

Control group: 8% → 9% (+1pp, within noise). No evidence of engine-wide drift.

### By tier
<table>

### What changed between measurements
<the actual list of shipped changes, dated>

### Top competing sources (off-site target list)
<ranked domains>

### Caveats
<model updates, unmeasured engines, capture-method limitations>
```

Ship the caveats section. A report without it is a sales document.
