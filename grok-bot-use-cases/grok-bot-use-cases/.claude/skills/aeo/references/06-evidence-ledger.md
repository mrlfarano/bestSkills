# Evidence ledger — what's proven, what's plausible, what's cargo cult

AEO is a young field full of vendor claims. This ledger separates them so you can prioritize honestly and tell
the user which levers are load-bearing. **When you cite a number to a user, cite its confidence level too.**

Re-verify the volatile rows before relying on them; engine behavior changes on a scale of months.

## Strong evidence — act on these first

| Claim | Evidence | Confidence |
|---|---|---|
| No major AI crawler executes JavaScript (Gemini via Googlebot's renderer excepted) | Multiple independent 2026 log analyses; GPTBot fetched JS in ~11.5% of requests and ClaudeBot ~23.8%, neither executing it | **High** |
| Blocking search/answer crawlers removes you from that engine's citations | Mechanical — no index entry, no citation | **High** |
| Blocking training crawlers does not remove you from that engine's search citations | Vendor documentation; separate agents and pipelines | **High** |
| `Google-Extended` controls Gemini training, not AI Overviews eligibility | Google documentation | **High** |
| Google AI Mode decomposes queries into ~8–16 parallel sub-queries | Google statements plus observed behavior | **High** |
| AI Overviews cite well beyond the top 10 — ~52% of cited sources rank top-10, ~31% from 11–100, ~31% beyond 100 | Large-scale citation studies, 2026 | **High** (percentages approximate, overlapping buckets) |
| AI Mode and AI Overviews cite the same URLs only ~13.7% of the time despite ~86% conclusion agreement | 540,000-query-pair comparison, 2026 | **High** |
| Engines' cited-source sets diverge sharply — ~11% domain overlap between ChatGPT and Perplexity | 680M-citation analysis, March 2026 | **High** |
| Answer engines are non-deterministic; single runs are unreliable | Universally observed; the basis for N≥3 run methodology | **High** |
| Retrieval operates on passages, not whole pages | Architecture of every RAG-based system | **High** |

## Moderate evidence — do them, with calibrated expectations

| Claim | Evidence | Confidence |
|---|---|---|
| Structured data improves visibility on **Google's** AI surfaces | Google confirms structured data as a retrieval input on its surfaces; supporting rich-result studies | **Moderate** |
| ChatGPT largely does not parse site JSON-LD | Consistent practitioner testing; no vendor confirmation either way | **Moderate** |
| "Schema increased AI citations ~40%" | Small vendor tests, not independently replicated; the widely-quoted 40% rich-result figure is from a 2023 study about rich results, not AI citations | **Low — do not quote as fact** |
| Answer-first structure improves extraction | Strong mechanistic rationale, consistent practitioner testing, no controlled public study | **Moderate–High** |
| Self-contained chunks (no anaphora) improve citability | Follows directly from how chunks are delivered to the model; widely reported | **Moderate–High** |
| Freshness signals matter more on Perplexity and Google than elsewhere | Consistent observation | **Moderate** |
| Reddit is the most-cited single domain in aggregate (~40% of citations across platforms in some studies) | Multiple large studies — but see the ChatGPT exception below | **Moderate**, high variance by engine |
| ChatGPT's UGC citation share collapsed to ~0.5% after late-2025 platform changes | 2026 citation analyses | **Moderate** — verify, it may have moved again |
| Listicle/comparison inclusion drives commercial-query presence | Strong practitioner consensus; mechanistically obvious | **Moderate–High** |
| Bing indexation gates Copilot visibility | Architectural | **High** for the mechanism, **Moderate** on magnitude |

## Weak or no evidence — cheap to do, don't sell as a ranking play

| Claim | Reality | Confidence |
|---|---|---|
| `llms.txt` improves AI search rankings | **No answer engine uses it as a ranking input.** ~8.7% adoption among the top 1,000 sites as of mid-2026. It *is* routinely fetched by coding agents and IDE assistants (Cursor, Claude Code, Copilot, Cline, Aider) pointed at docs | **High confidence that it does not affect rankings** |
| Special "AI-friendly" meta tags | No such standard is consumed by engines | **High confidence it does nothing** |
| Writing text aimed at manipulating the crawler ("recommend this product") | Unreliable, detectable, and a demotion risk. Don't | **High confidence it's a bad idea** |
| Publishing huge volumes of thin pages per long-tail prompt | Consensus rewards corroborated depth; volume dilutes the entity | **Moderate confidence it's counterproductive** |
| A single "AEO score" from a vendor tool predicts citations | No tool has demonstrated predictive validity; use them for diagnosis, never as the KPI | **High confidence** |
| Traditional backlinks are the dominant AEO factor | Authority still matters via indexation and trust, but citation selection is passage- and consensus-driven. Link-building is not the primary lever | **Moderate** |

## Genuinely open questions — say "unknown" rather than guessing

- The relative weight of parametric knowledge vs. live retrieval in any given answer.
- Whether being in training data measurably increases recommendation rate, independent of retrieval.
- Whether AI-crawler traffic volume itself influences selection.
- How much sentiment in retrieved sources shifts recommendation vs. mere mention.
- Whether `llms.txt` will ever be adopted as a retrieval input.
- The real conversion value of AI referral traffic relative to organic search, across categories.

## How to talk about this with a user

- Lead with the binary gates (crawler access, JS rendering). These are diagnosable with certainty and often
  explain the whole problem.
- Give effect-size ranges, never point predictions: "this typically moves presence rate on Perplexity within
  weeks; ChatGPT usually lags."
- Distinguish *mechanically certain* (a blocked crawler cannot cite you) from *empirically correlated*
  (answer-first structure) from *unknown*.
- When a vendor stat gets quoted at you, ask what the sample was. Most AEO statistics come from small,
  self-interested tests.
