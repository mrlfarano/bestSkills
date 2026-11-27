# Chunk architecture — writing passages that survive retrieval

Answer engines do not read your page. They split it into passages, embed them, re-rank them against a sub-query,
and hand the winning passages to a model **stripped of everything around them**. Your section is judged alone,
by a reader who cannot see the paragraph above it.

Write every section as if it will be read in isolation, because it will be.

---

## The seven checks

`scripts/chunk_lint.py` enforces these. Understand them before you rewrite.

### 1. Answer-first (highest weight)

The direct answer goes in the **first 40–60 words**, before context, narrative, or setup. Retrieval scoring and
the model's own extraction both favor the opening of a passage.

> **Bad** — the answer is in sentence four:
> *"Feature flags have been around since the early days of continuous delivery. Many teams struggle with release
> risk. Over the years, various approaches emerged. Acme Flags is an open-source feature flag platform that lets
> teams ship code to production without releasing it to users."*

> **Good** — answer first, context after:
> *"Acme Flags is an open-source feature flag platform that lets teams deploy code to production without
> releasing it to users. It supports percentage rollouts, targeting rules, and instant kill switches, and runs
> self-hosted or as a managed service. Teams typically adopt it to decouple deploy from release and cut rollback
> time."*

### 2. No anaphora across the chunk boundary

A passage beginning with **It / This / They / These / That / The above / Such / Here / Additionally / However /
Also** is unusable alone — the referent lives in a chunk the model never received.

> **Bad:** *"It also supports gradual rollouts across multiple environments."*
> **Good:** *"Acme Flags supports gradual rollouts across multiple environments."*

Repeating the subject reads slightly redundantly to a human scanning the whole page. Do it anyway. The cost is
mild repetition; the benefit is the passage being citable at all.

### 3. Entity completeness

Each chunk names the **product** and its **category** explicitly at least once. The model needs to know what the
passage is about without the page title, breadcrumb, or nav — none of which travel with the chunk.

Also spell out on first use in each chunk: acronyms, version numbers, and any internal jargon.

### 4. Definitional form

State key concepts in the copular shape models lift verbatim: **"X is a Y that Z."**

> *"A feature flag is a conditional in application code that turns functionality on or off at runtime without a
> redeploy."*

This single sentence pattern is disproportionately effective — it is exactly the shape of a definition answer,
so it gets extracted whole. Give every glossary term, product, and core concept one.

### 5. Self-contained statistics

A number needs **value + population + action + timeframe + source** in the same sentence. Orphan numbers are
dropped because the model cannot attribute or qualify them.

> **Bad:** *"Teams saw a 40% improvement."*
> **Good:** *"In a 2026 survey of 312 engineering teams using Acme Flags, median rollback time fell 40%, from 25
> minutes to 15 minutes (Acme State of Delivery Report, 2026)."*

If the user cannot supply the underlying source, write `TODO(claim)` and leave the number out. Never invent the
provenance of a statistic.

### 6. One concept per chunk, 150–350 words

Below ~100 words a passage lacks enough signal to rank. Above ~400 it mixes concepts, dilutes its embedding, and
matches nothing precisely. Split multi-concept sections; merge stubs.

Structure the page so H2/H3 boundaries fall on concept boundaries — the heading is what the chunker splits on.

### 7. Question-shaped, specific headings

Headings should match the phrasing of the query being answered.

| Bad | Good |
|---|---|
| "Overview" | "What is Acme Flags?" |
| "Pricing" | "How much does Acme Flags cost?" |
| "Benefits" | "Why use feature flags instead of long-lived branches?" |
| "Getting started" | "How do you install Acme Flags in a Next.js app?" |
| "Comparison" | "Acme Flags vs LaunchDarkly: which is better for self-hosted teams?" |

Avoid clever, vague, or branded-only headings. "Ship with confidence" retrieves for nothing.

---

## Formats that get extracted well

- **Comparison tables** — pulled almost verbatim into answers. Label rows and columns explicitly; don't rely on
  visual grouping.
- **Numbered step lists** — the canonical "how do I" answer shape. One action per step, imperative voice.
- **Definition lists and glossaries** — dense, self-contained, highly citable.
- **Explicit Q&A sections** — the H2 is the question, the first sentence is the answer. Real questions users ask,
  not manufactured filler.
- **Specification tables** — limits, supported versions, pricing tiers, compliance certifications.

## Formats that get dropped

- Text baked into images and diagrams with no alt text or transcript.
- Content behind tabs/accordions that is **injected on interaction** (content merely hidden with CSS is fine —
  it's in the HTML).
- Long narrative paragraphs with the point buried in the middle.
- Marketing copy with no extractable proposition ("empowering teams to unlock their potential").
- Tables built from `<div>`s with no semantics.
- PDFs, when an HTML version doesn't exist. Some engines parse them; several don't. Always ship HTML too.

---

## Page-level structure that supports good chunks

```
H1: Primary entity + primary intent          ("Acme Flags: open-source feature flag platform")
  ├─ Answer paragraph (40–60 words, no fluff, defines the entity)
  ├─ Key facts table / spec block             (extractable, scannable)
  ├─ H2: What is X?                           (definitional chunk)
  ├─ H2: How does X work?                     (mechanism chunk)
  ├─ H2: Who is X for?                        (ICP chunk — feeds fan-out qualifiers)
  ├─ H2: How much does X cost?                (pricing chunk — high commercial intent)
  ├─ H2: X vs <competitor>                    (comparison chunk)
  ├─ H2: Common questions                     (Q&A chunks)
  └─ Last updated: <date> + named author with credentials
```

Every H2 above is a standalone retrievable answer. That is the point of the structure.

---

## Rewriting workflow

1. Run `python3 scripts/chunk_lint.py --url <page>` (or `--path 'content/**/*.md'`).
2. Fix in this order: **anaphora breaks → answer-first → entity completeness → orphan stats → headings → size.**
   Anaphora and answer-first are the two that flip a chunk from uncitable to citable.
3. Re-run the linter; aim for every chunk ≥ 70/100 and no `critical` findings.
4. Sanity-check by hand: copy one chunk into a blank document. Can a stranger tell what product it's about, what
   the claim is, and where the numbers came from? If not, the linter score is lying to you.

## The verbatim test

The best single heuristic in AEO: **could a model quote this sentence directly as an answer, with attribution,
and be correct?** If yes, it is a candidate for citation. If it needs the previous paragraph, a chart, or the
nav bar to make sense, it is not.
