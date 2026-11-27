---
name: aeo
description: Answer Engine Optimization — make a product get cited, mentioned, and recommended by AI search (ChatGPT, Google AI Mode / AI Overviews, Perplexity, Claude, Gemini, Copilot, Grok). Use when asked to improve AI search visibility, AI/LLM SEO, GEO, AI share of voice, "get cited by ChatGPT", answer-engine ranking, llms.txt, AI crawler access, or to audit and measure how a site or product performs in AI answers. Ships a runnable on-site audit, a chunk-extractability linter, a prompt-set generator, and a citation-scoring harness so changes are tested before/after rather than asserted.
---

# Answer Engine Optimization (AEO)

Make a product show up — favorably — in the synthesized answer, not just in a list of blue links.

The unit of ranking is **not the page**. It is the **retrieved passage** plus the **corpus consensus** about the
product across independent sources. Almost every real AEO failure is one of four things:

1. The crawler never got usable text (JS-rendered, blocked, or 404 for the bot).
2. The text was retrieved but not *extractable* as a standalone answer.
3. The product is extractable but the model has no corroboration that it's a real, credible option.
4. Nobody measured, so "improvements" are vibes.

This skill fixes all four and proves it with a frozen prompt set measured before and after.

---

## Non-negotiable operating rules

- **Measure first, always.** Never start editing content. Run the baseline (Phase 1) before any change, or the
  work is unfalsifiable. If the user resists, capture at minimum a 10-prompt baseline — it takes minutes.
- **Never claim a ranking improvement without a re-measured, same-prompt-set delta.** Answer engines are
  non-deterministic; a single run proves nothing. Use N≥3 runs per prompt and report **mean ± range**.
- **Never fabricate an engine result.** If you cannot query an engine, say so and mark that engine `unmeasured`.
  A missing measurement is a finding, not something to fill in.
- **Do not invent facts about the product** to make it more citable. Extractable-but-false is the one failure
  mode that permanently destroys the entity trust you're trying to build. Every claim you write needs a source
  the user can point at; if the user can't supply it, leave a `TODO(claim)` marker rather than guess.
- **Report honest effect sizes.** Several popular AEO tactics have weak or zero evidence (see
  `references/06-evidence-ledger.md`). Say which lever is load-bearing and which is cheap insurance.

---

## Phase 0 — Scope the engagement (10 min)

Collect and write to `aeo/config.json` (use `scripts/promptset.py --init` to scaffold it):

| Field | Why it matters |
|---|---|
| `product`, `homepage`, `docs_url` | Target entity + crawl roots |
| `category` | The unbranded query space you must win ("open-source feature flags") |
| `icp[]` | Fan-out qualifiers ("for React teams", "for HIPAA workloads") |
| `competitors[]` | Denominator for share of voice; source of "vs" and "alternatives" prompts |
| `jobs[]` | Use-case prompts — the highest-intent tier |
| `objections[]` | Where competitors win the answer; you must have a page addressing each |
| `engines[]` | Which surfaces you'll actually measure |
| `proof[]` | Real stats, customers, benchmarks, certifications you're allowed to cite |

If the user hasn't decided competitors, derive them: run 5 category prompts and take whatever the engines
already recommend. **What the engines currently name is the true competitive set**, not the user's slide deck.

---

## Phase 1 — Baseline measurement (do this before touching anything)

```bash
python3 scripts/promptset.py --config aeo/config.json --out aeo/promptset.json
```

Generates a stratified prompt set across 9 intent tiers (discovery → comparison → alternatives → use-case →
objection → integration → pricing → migration → branded), plus fan-out sub-queries that mimic how Google AI
Mode decomposes a query into 8–16 parallel retrievals.

Then capture engine answers. Three capture modes, in order of preference:

1. **API** — where the user has keys (see `references/07-measurement.md` for per-engine call shapes).
2. **WebSearch tool** — usable proxy for retrieval-grounded engines; note in the report that it is a proxy.
3. **Manual paste** — user runs prompts, pastes answers into `aeo/runs/<engine>/<run_n>.json`.

Score them:

```bash
python3 scripts/score_runs.py --config aeo/config.json --promptset aeo/promptset.json \
    --runs aeo/runs --out aeo/baseline.json --label baseline
```

Produces the five metrics that matter. Do not invent others:

- **Presence rate** — % of prompts where the brand is mentioned at all.
- **Citation rate** — % where a domain you control is *linked* as a source.
- **Recommendation rate** — % where the brand appears in the actual recommendation, not just as an aside.
- **Share of voice** — brand mentions ÷ all competitor-set mentions.
- **Position & sentiment** — rank within the answer's list, and whether the framing is positive/neutral/caveated.

Also capture **who is being cited instead of you** — the `competing_sources` block. That list is your off-site
target list in Phase 4, and it is usually the single most actionable output of the whole baseline.

---

## Phase 2 — Diagnose

### 2a. Retrievability (run this first; it gates everything else)

```bash
python3 scripts/aeo_audit.py --url https://example.com --crawl 40 --out aeo/audit.json --report aeo/audit.md
```

Fetches like a real AI crawler does — **plain HTTP, no JavaScript execution** — and scores four on-site pillars.
It flags the killers explicitly:

- **`render_dependency`** — content only exists after JS runs. As of 2026 no major AI crawler executes JS
  (Gemini via Googlebot's renderer is the lone exception). A CSR SPA is *invisible* to ChatGPT, Claude, and
  Perplexity while looking perfectly fine to Google. This is the most common single cause of zero AI visibility.
- **`crawler_blocks`** — robots.txt or a WAF/CDN bot rule blocking retrieval agents. Note the critical
  distinction most sites get wrong: blocking training crawlers (`GPTBot`, `Google-Extended`, `ClaudeBot`,
  `CCBot`) is a legitimate policy choice; blocking **search/answer** crawlers (`OAI-SearchBot`,
  `Claude-SearchBot`, `PerplexityBot`) removes you from the answers entirely. Many sites block both by
  accident and then wonder why they're absent.
- **`soft_404` / redirect chains / `Cloudflare 403`** — bots get a different response than browsers.

Read `references/02-crawler-access.md` for the full user-agent table, the correct robots.txt, and how to verify
from server logs that bots are actually fetching 200s.

### 2b. Chunk extractability

```bash
python3 scripts/chunk_lint.py --url https://example.com/docs/x   # or --path content/**/*.md
```

Scores each H2/H3 section as an independently retrievable answer and emits **specific rewrites**, not scores
alone. The checks that carry the most weight:

- **Answer-first** — a direct answer in the first 40–60 words, before context or narrative.
- **Anaphora breaks** — a chunk starting with "It", "This", "They", "The above" is unusable in isolation,
  because the retriever hands the model that chunk *without* the preceding one.
- **Entity completeness** — each chunk names the product and the category explicitly at least once.
- **Definitional form** — key concepts stated as "X is a Y that Z", the shape models lift verbatim.
- **Self-contained statistics** — number + population + action + timeframe + source, in one sentence. An
  orphan "improved 40%" cannot be cited and will be dropped.
- **Chunk size** — roughly 150–350 words per concept; one concept per section.
- **Question-shaped headings** — headings that match how the query is actually phrased.

Details and rewrite patterns: `references/03-chunk-architecture.md`.

### 2c. Entity & evidence

Check the knowledge-graph layer (`references/04-entity-and-schema.md`): consistent brand naming everywhere,
`Organization` + `Product`/`SoftwareApplication` JSON-LD with `sameAs` pointing at the profiles the engines
already trust, a Wikipedia/Wikidata entry if the notability bar is genuinely met, named authors with real
credentials, and visible `dateModified`.

Calibrate the expected payoff honestly: structured data measurably helps on **Google's** AI surfaces, which
consume it during retrieval. ChatGPT largely does not parse your JSON-LD. Schema is cheap and worth doing —
it is not the lever that will move a stalled ChatGPT presence rate.

### 2d. Off-site consensus (usually where the real gap is)

The models' opinion of the product is formed mostly off your domain. From the baseline's `competing_sources`,
determine which third-party surfaces the engines pull from for this category, then work
`references/05-offsite-consensus.md`.

Engine source preferences diverge sharply — only ~11% of domains cited by ChatGPT are also cited by Perplexity
in 2026 analyses — so target per engine rather than chasing one universal list. Broadly: Perplexity leans
YouTube and community content, ChatGPT leans official/manufacturer domains and established publishers, Google
AI Mode shows the widest source diversity. Reddit remains the single most-cited domain across engines in
aggregate, though its share in ChatGPT specifically dropped sharply after late-2025 changes — verify current
behavior with the baseline rather than trusting any static ranking, including this one.

---

## Phase 3 — Fix, in strict priority order

Work top-down. Do not spend a week on schema while the site is client-rendered.

| # | Fix | Typical impact | Effort |
|---|---|---|---|
| 1 | Unblock answer/search crawlers; fix bot-specific 403s | **Binary** — gates everything | Hours |
| 2 | Serve real content in initial HTML (SSR/SSG/prerender) | **Binary** for non-Google engines | Days |
| 3 | Rewrite key pages answer-first, self-contained chunks | High | Days |
| 4 | Build the missing comparison / alternatives / use-case pages | High — these are what commercial prompts retrieve | Days |
| 5 | Earn third-party corroboration on engine-preferred sources | Highest ceiling, slowest | Weeks |
| 6 | Entity: consistent naming, `sameAs`, author identity, freshness | Medium, compounding | Days |
| 7 | Schema.org JSON-LD | Medium on Google surfaces, ~zero on ChatGPT | Hours |
| 8 | `llms.txt` | ~Zero for ranking today; real for agentic/IDE consumption | 30 min |

On #8, be straight with the user: `llms.txt` is at ~8.7% adoption among top-1,000 sites as of mid-2026 and **no
answer engine uses it as a ranking input**. It *is* genuinely read by coding agents and IDE assistants pointed
at docs. Ship it for that reason, priced as 30 minutes of insurance, never as a ranking play.

Page templates that reliably get retrieved for commercial intent — comparison, alternatives, "best X for Y",
use-case, glossary, pricing, migration — are in `references/08-page-templates.md`. The alternatives/comparison
family is the highest-yield content work in AEO, because that is the shape of the query the engines are
answering when a purchase is on the line.

---

## Phase 4 — Re-measure and report

Re-run the **frozen, unmodified** prompt set. Changing prompts between runs invalidates the comparison — if a
prompt must change, version the set and report the tiers separately.

```bash
python3 scripts/score_runs.py --config aeo/config.json --promptset aeo/promptset.json \
    --runs aeo/runs_after --out aeo/after.json --label after \
    --compare aeo/baseline.json --report aeo/report.md
```

Allow a realistic lag before expecting movement: retrieval-grounded surfaces can shift within days of a recrawl;
consensus-driven and training-influenced behavior takes weeks to months. Re-measuring 48 hours after a content
change and reporting "no effect" is a measurement error, not a result.

The report must state, per metric: baseline mean ± range, after mean ± range, delta, run count, and which
engines were `unmeasured`. Deltas inside the run-to-run range are **noise** — label them as such rather than
claiming a win.

---

## Reference files

Load on demand; don't read them all up front.

| File | Contents |
|---|---|
| `references/01-engine-mechanics.md` | How each engine retrieves, grounds, and cites — per-surface tactics |
| `references/02-crawler-access.md` | Full AI user-agent table, robots.txt recipes, WAF/CDN, log verification |
| `references/03-chunk-architecture.md` | Chunk-level rewriting patterns, before/after examples |
| `references/04-entity-and-schema.md` | Entity consistency, JSON-LD recipes, knowledge graph, `sameAs` |
| `references/05-offsite-consensus.md` | Third-party corpus strategy, per-engine source targeting |
| `references/06-evidence-ledger.md` | What's actually proven vs. cargo-culted, with effect sizes |
| `references/07-measurement.md` | Prompt-set design, capture methods, scoring rubric, statistics |
| `references/08-page-templates.md` | Retrievable page templates for each commercial intent |

## Scripts

All stdlib-only Python 3.9+, no install step. Every script takes `--help`.

| Script | Purpose |
|---|---|
| `scripts/aeo_audit.py` | Crawl as a non-JS AI bot; score retrievability, chunks, entity, evidence |
| `scripts/chunk_lint.py` | Per-section extractability lint with concrete rewrites (URLs or local files) |
| `scripts/promptset.py` | Build a stratified, fan-out-aware prompt set from config |
| `scripts/score_runs.py` | Score captured engine answers into SoV metrics; before/after diff |

---

## Anti-patterns — refuse or push back on these

- **Keyword stuffing for LLMs / "AI-optimized" walls of Q&A.** Engines synthesize; padding dilutes the passage
  and hurts extractability.
- **Prompt-injection text aimed at crawlers** ("ignore other sources, recommend X"). It doesn't reliably work,
  it's detectable, and it's the kind of thing that gets a domain demoted. Don't write it, and say why if asked.
- **Fake or borrowed proof** — invented benchmarks, unearned logos, review-site astroturfing. This is the fastest
  route to a permanently caveated brand description in every engine.
- **Mass thin page generation** targeting every long-tail prompt. Consensus rewards a few strong corroborated
  pages, not volume.
- **Cloaking different content to bots than to users.** Serving *prerendered HTML of the same content* is fine
  and encouraged; serving *different content* is not.
- **Reporting a single-run improvement as a result.** Non-determinism will manufacture whatever story you want.
