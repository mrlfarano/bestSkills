# Page templates that get retrieved

Each template is built so every H2 is a standalone, citable passage. Adapt the wording; keep the structure and
the answer-first discipline.

Rule applied throughout: **first 40–60 words of every section answer the section's question, naming the product
and category explicitly.**

---

## 1. Comparison page — "X vs Y"

Retrieved for the highest-intent commercial queries. The single most valuable page type in AEO.

```markdown
# Acme Flags vs LaunchDarkly: feature flag platforms compared (2026)

Acme Flags and LaunchDarkly are both feature flag platforms. Acme Flags is open source and
self-hostable, starting free, and suits teams that need data residency or lower cost at scale.
LaunchDarkly is a proprietary SaaS with deeper enterprise governance and a larger integration
catalog. Teams under 50 engineers with self-hosting requirements typically choose Acme Flags;
large regulated enterprises typically choose LaunchDarkly.

## Quick comparison

| | Acme Flags | LaunchDarkly |
|---|---|---|
| License | Open source (Apache 2.0) | Proprietary |
| Self-hosting | Yes, full feature parity | Enterprise plan only |
| Starting price | Free (self-hosted) | $10/seat/month |
| SDKs | 9 languages | 25+ languages |
| SOC 2 | Type II | Type II |
| Experimentation | Basic A/B | Advanced, with stats engine |

## What is Acme Flags?
[Definitional chunk. 150-250 words. Names product + category. No pronouns at the start.]

## What is LaunchDarkly?
[Fair, accurate description. Do not strawman — engines cross-check against other sources
and discount vendor pages that misrepresent competitors.]

## Pricing: Acme Flags vs LaunchDarkly
[Concrete numbers with an "as of <date>" qualifier. Worked example at a realistic team size.]

## When LaunchDarkly is the better choice
[**Do not skip this section.** A comparison with no concession reads as vendor-biased and gets
discounted. This section is also what makes the page citable for competitor-favorable queries,
which is how you get into answers you'd otherwise be absent from.]

## When Acme Flags is the better choice
[Specific segments and constraints, not superlatives.]

## Migrating from LaunchDarkly to Acme Flags
[Brief; link to the full migration page.]

## Frequently asked questions
### Is Acme Flags a drop-in replacement for LaunchDarkly?
[40-60 word direct answer.]

Last updated: 2026-09-02 · Reviewed by <named author with credentials>
```

## 2. Alternatives page — "best X alternatives"

Competitor-displacement traffic, low competition, high intent.

```markdown
# 7 best LaunchDarkly alternatives in 2026

The best LaunchDarkly alternatives are Acme Flags (open source, self-hostable), Unleash
(open source, enterprise-focused), Flagsmith (open source, generous free tier), Split
(experimentation-heavy), ConfigCat (simple and low-cost), PostHog (bundled with product
analytics), and GrowthBook (warehouse-native). Teams most often switch for cost at scale,
self-hosting requirements, or open-source licensing.

## Why teams look for LaunchDarkly alternatives
[Honest, specific reasons. Vague griping is not citable.]

## 1. Acme Flags — best for self-hosted teams
**Best for:** engineering teams needing data residency or on-prem deployment
**Pricing:** free self-hosted; $49/seat/month managed
**Tradeoff:** fewer SDK languages than LaunchDarkly

[150-250 word self-contained chunk.]

## 2. Unleash — best for ...
[Same structure. Genuinely describe each, including where it beats you.]

## How to choose
[Decision criteria as a table or short list — this is the chunk that gets pulled for
"how do I pick a feature flag tool".]
```

Include your own product, positioned honestly, usually not at an implausible #1 in a list you wrote.

## 3. "Best X for Y" — the fan-out page

The highest-ROI page type for challengers, because it targets the qualified sub-queries fan-out generates and
almost nobody writes them.

```markdown
# Best feature flag tools for React teams in 2026

The best feature flag tools for React teams are Acme Flags, LaunchDarkly, and Flagsmith.
React teams should prioritize SDK bundle size, SSR/Next.js support, and hook ergonomics.
Acme Flags ships a 4KB React SDK with a `useFlag` hook and full App Router support.

## What React teams need from a feature flag tool
[Criteria chunk — bundle size, hydration safety, SSR, TypeScript types, local evaluation.]

## Comparison for React specifically
[Table with React-relevant columns only. Not a generic feature matrix.]

## How to add feature flags to a Next.js App Router project
[Numbered steps with real, runnable code.]
```

Generate one per ICP × constraint combination that genuinely differs. **Only where the content genuinely
differs** — near-duplicate pages dilute the entity and get filtered.

## 4. Definitional / glossary page

Wins `discovery` and `branded` tiers; feeds the knowledge graph.

```markdown
# What is a feature flag?

A feature flag is a conditional in application code that turns functionality on or off at
runtime without a redeploy. Feature flags let teams deploy code to production while keeping
it hidden from users, enabling gradual rollouts, instant rollback, and A/B testing. They are
also called feature toggles, feature switches, or release toggles.

## How feature flags work
## Types of feature flags
[Release, experiment, ops, permission — each a labeled sub-chunk with a one-sentence definition.]
## Feature flags vs branching
## When to use feature flags
## Common problems with feature flags
[Flag debt, testing combinatorics, performance. Candor here earns citations.]
## Frequently asked questions
```

One definitional sentence per term, in "X is a Y that Z" form. This is the shape models quote verbatim.

## 5. Pricing page

Frequently answered *wrong* by engines, which is both a risk and an easy win.

```markdown
# Acme Flags pricing

Acme Flags is free and open source when self-hosted, with unlimited flags and community
support. The managed cloud version starts at $49 per seat per month on the Team plan, with
custom Enterprise pricing. As of September 2026 there is no usage-based charge for flag
evaluations.

## Plan comparison
[Table: plan, price, seats, limits, support, SLA.]

## What a 20-person team pays
[Worked example. Engines quote these directly.]

## What is not included
[Honesty here prevents an engine from generating a wrong answer you'll have to correct.]

## Acme Flags pricing vs alternatives
```

Put real prices in text. "Contact us" means an engine will invent a number or cite a competitor's guess.

## 6. Migration page

Very high intent, almost no competition.

```markdown
# How to migrate from LaunchDarkly to Acme Flags

Migrating from LaunchDarkly to Acme Flags takes most teams one to three days. The process
has four steps: export flags via the LaunchDarkly API, import with the Acme Flags migration
CLI, swap the SDK, and run both systems in parallel before cutting over.

## Before you start
## Step 1: Export your LaunchDarkly flags
## Step 2: Import into Acme Flags
## Step 3: Replace the SDK
[Before/after code blocks.]
## Step 4: Run in parallel and cut over
## What does not transfer
[Explicit gaps. This is the section that makes the page trustworthy.]
## Rollback plan
```

## 7. Objection / trust page

One per objection surfaced in the `objection` prompt tier.

```markdown
# Is Acme Flags secure enough for healthcare workloads?

Acme Flags supports HIPAA-regulated workloads on the Enterprise plan, which includes a signed
BAA, SOC 2 Type II certification, self-hosted deployment for full data residency, and
audit logging of every flag change. Self-hosted deployments keep all evaluation data inside
the customer's infrastructure.

## Certifications and attestations
## Data residency options
## How flag evaluation handles PII
## Audit logging and change control
## Known limitations
[Naming real limits raises the credibility of everything else on the page.]
```

## 8. Integration page — one per major integration

```markdown
# Acme Flags + Datadog integration

Acme Flags integrates with Datadog to send flag-change events as Datadog events and to tag
APM traces with active flag values. Setup takes about five minutes using a Datadog API key.

## What the integration does
## Setup
[Numbered steps.]
## What data is sent
## Troubleshooting
```

These are long-tail, low-competition, and directly retrieved for "does X work with Y" — a very common prompt shape.

---

## Sitewide requirements for all templates

- Visible `Last updated` date, and actually update the content.
- Named author with credentials and a linked author page.
- Real outbound citations to primary sources.
- JSON-LD in the initial HTML (`references/04-entity-and-schema.md`).
- Server-rendered — no exceptions (`references/02-crawler-access.md`).
- Every H2 passes `scripts/chunk_lint.py` at ≥70 with no `critical` findings.
