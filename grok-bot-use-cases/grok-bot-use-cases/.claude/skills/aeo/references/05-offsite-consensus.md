# Off-site consensus — where the model's opinion actually forms

Most of what an answer engine believes about a product comes from sources the product doesn't control. When a
model answers "what's the best X for Y", it is summarizing an apparent consensus across independent sources. You
can write a perfect website and still lose that answer to a competitor who appears in more of the retrieved set.

**Diagnostic:** if presence rate is low across *all* engines while the on-site audit scores well, the problem is
consensus, not content. This is the most common plateau, and the slowest to fix.

## Start from the data, not from a generic list

Your baseline run produced a `competing_sources` block: the domains actually cited when your category is queried.
That list is your target list. It beats every published "top domains" ranking, because it is specific to your
category, your phrasing, and this month.

Engine source preferences diverge far more than people expect — analyses in 2026 found only about **11% domain
overlap between ChatGPT and Perplexity citations**. There is no single list that wins everywhere. Target per
engine, using your own measurements.

Broad tendencies worth knowing (verify, don't assume):

| Engine | Leans toward |
|---|---|
| Perplexity | YouTube, community content, recent posts, listicles |
| ChatGPT | Official/manufacturer domains, established publishers; UGC share dropped sharply after late-2025 changes |
| Google AI Mode | Widest source diversity, including deep pages far outside the top 10 |
| Claude | Primary and technical sources, documentation, specs, analyst material |
| Copilot | Highly concentrated on a few authoritative domains |
| Grok | Real-time X content |

Aggregate across engines, Reddit remains the most-cited single domain — but the ChatGPT exception above shows why
you check rather than assume.

---

## The surfaces, by leverage

### 1. Third-party "best of" listicles — highest leverage for commercial queries

When someone asks an engine for the best tool in a category, it overwhelmingly retrieves and synthesizes
*existing listicles*. Being in them is close to a prerequisite.

How to actually get in:
- Search your category's core listicle queries and enumerate the top 20–30 ranking articles.
- For each, find whether you're included, excluded, or described inaccurately.
- Contact the author with something genuinely useful: a correction, a free account, real differentiators, a
  specific use case they don't cover. Most of these articles are updated periodically and authors want accuracy.
- Track inclusion as a metric. Going from 3/30 to 20/30 listicles moves presence rate more than any on-site work.
- Where the category has no good listicle, **write one yourself** — genuinely even-handed, including honest
  competitor strengths. Biased roundups get discounted; fair ones get cited, including for competitors' queries.

### 2. Review platforms

G2, Capterra, TrustRadius, Product Hunt, plus vertical-specific sites. These are structured, comparison-shaped,
and constantly retrieved.

- Claim and fully complete the profile — an incomplete profile is retrieved with gaps.
- Get real reviews from real customers through legitimate outreach. **Never incentivize positive reviews or
  seed fake ones**; platforms detect it, engines pick up the resulting controversy, and the brand gets a
  permanent caveat.
- Fill category and feature taxonomies completely — that's what maps you to "best X for Y" queries.
- Respond to negative reviews substantively; the response text is retrieved alongside the review.

### 3. Community platforms

Reddit, Hacker News, Stack Overflow, Discord/Slack communities with public archives, and category-specific forums.

The rule that matters: **participate honestly, with disclosure.** Astroturfing is detected by communities and by
the engines that ingest the resulting threads, and the failure mode is a permanent negative association.

What works:
- Genuinely answer questions in your problem space where you have expertise, disclosing affiliation.
- Do AMAs, post honest post-mortems, publish technical deep-dives that stand alone.
- When someone asks for recommendations and you fit, say so with your affiliation stated plainly.
- Fix the reasons people say bad things about you; the threads follow.

### 4. YouTube — disproportionately valuable, consistently neglected

Video is heavily cited by Perplexity and increasingly elsewhere, and the competition is thin.

- Publish **transcripts and captions** — that's the text that gets retrieved, not the video.
- Title and chapter videos with question phrasing.
- Tutorials, comparisons, and honest walkthroughs outperform brand films.
- Enable third-party creators: give them access, docs, and reasons to cover the product.

### 5. Established publishers and trade press

Slower, but ChatGPT and Copilot weight these heavily. Original data is the reliable way in: a survey, benchmark,
or dataset gives journalists a reason to cite you and gives engines a fact only you can be the source for.

### 6. Documentation and technical corpora

For developer products, docs are often the single most-retrieved property — especially on Claude. Also: package
registry descriptions, GitHub READMEs, awesome-lists, cloud marketplace listings, integration directories on
partners' sites (a partner's "works with" page is an independent corroborating source).

### 7. Wikipedia / Wikidata

See `references/04-entity-and-schema.md`. Wikidata is achievable and underrated; Wikipedia requires real
notability and punishes promotional attempts.

---

## The comparison surface you *can* control

Competitors publish "X vs You" pages that frame you unfavorably, and those pages get retrieved for your own
brand queries. Publish your own comparison content — and make it honest:

- "Acme Flags vs LaunchDarkly"
- "Best LaunchDarkly alternatives"
- "Migrating from LaunchDarkly to Acme Flags"
- "Acme Flags vs LaunchDarkly vs Unleash"

**Concede real weaknesses.** Engines synthesize across sources; a comparison that claims total superiority
conflicts with the rest of the corpus and gets discounted or explicitly flagged as vendor-biased. A comparison
that says "LaunchDarkly is stronger for large enterprise procurement; Acme Flags is stronger for self-hosted,
cost-sensitive teams" gets cited *and* wins the segment it claims. Honesty here is the effective tactic, not just
the ethical one.

Templates: `references/08-page-templates.md`.

---

## Sequencing a consensus program

| Weeks | Work |
|---|---|
| 1–2 | Claim/complete every profile: G2, Capterra, Crunchbase, LinkedIn, registries, marketplaces. Wikidata item. |
| 2–4 | Listicle audit and outreach. Publish own comparison and alternatives pages. |
| 3–8 | Review generation from real customers. YouTube with transcripts. Community participation begins. |
| 6–16 | Original data asset (survey/benchmark) → publisher outreach. Partner integration directories. |
| Ongoing | Monitor `competing_sources` each measurement cycle; new domains appear as engines change. |

Expect **weeks to months** for consensus changes to appear in answers. Set that expectation up front so nobody
declares failure at day three.

## What not to do

- Paid or incentivized reviews, review-gating, fake community accounts.
- Mass low-quality guest posts and link schemes — engines are not counting links the way 2012 SEO did, and the
  reputational cost is real.
- Pressuring listicle authors, or offering payment for inclusion without disclosure.
- Writing "objective" roundups that always conclude with your product winning. Transparent, and discounted.
