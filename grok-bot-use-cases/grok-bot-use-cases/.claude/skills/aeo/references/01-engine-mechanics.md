# How each answer engine actually works

Tactics only make sense against a retrieval mechanism. This file describes what each surface does between the
user's question and the cited answer, and what that implies for you.

## The shared pipeline

Every major answer engine runs roughly the same five stages:

1. **Query understanding / decomposition** — the question is rewritten and often split into several sub-queries.
2. **Retrieval** — sub-queries hit an index (a partner search index, a proprietary crawl, or both), returning
   candidate documents.
3. **Chunking & re-ranking** — documents are split into passages; passages are re-ranked for relevance to each
   sub-query. **This is the step that decides whether you are in the answer.** Whole-page quality is only an
   input to getting retrieved; passage quality decides selection.
4. **Synthesis** — the model writes an answer grounded in the selected passages, plus its parametric knowledge
   (what it learned in training).
5. **Citation attachment** — links are attached to the claims. Note that attachment is partly post-hoc: a source
   can influence the answer without being cited, and a cited source is not always the one that shaped the text.

Two consequences worth internalizing:

- **Being mentioned ≠ being cited.** Mentions come from parametric knowledge and consensus; citations come from
  live retrieval. They need different fixes. Presence rate with a low citation rate means the model *knows* you
  but isn't retrieving you — a crawlability or chunk problem. Citation rate with low recommendation rate means
  you're retrieved but framed as an also-ran — a positioning and corroboration problem.
- **Query fan-out means you rank for questions nobody typed.** Google AI Mode decomposes a single query into
  roughly 8–16 parallel sub-queries covering different intents and qualifiers. Your content is competing for the
  *sub-queries*, which is why narrow, qualifier-rich pages ("X for HIPAA workloads") outperform one broad page.

---

## Google — AI Overviews and AI Mode

**Retrieval:** Google's own index, plus the Knowledge Graph, structured data, Shopping, and other verticals.
Googlebot's rendering service executes JavaScript, so Google is the most forgiving surface for CSR sites.

**Selection:** Undisclosed, but the observed behavior is consistent: freshness, independent corroboration,
entity clarity, and synthesis-friendly structure correlate with citation.

**The number that should change your strategy:** only about half of cited sources rank in the classic top 10.
Roughly a third come from positions 11–100 and another third from beyond position 100. Fan-out reaches deep for
sub-query-specific passages. **You do not need to rank #1 to be cited** — you need the best passage for a
specific sub-query.

**AI Overviews and AI Mode are different surfaces.** Across large-scale query comparisons they cite the same
URLs only ~14% of the time while reaching similar conclusions ~86% of the time. Measure them separately; a win
in one does not transfer.

**Implications:**
- Structured data is a genuine input here (unlike on ChatGPT). Do it properly.
- Target sub-query space: qualifiers, ICP segments, constraints, comparisons.
- Freshness signals (`dateModified`, visible update dates, actually-updated content) matter more than on other
  surfaces.
- Blocking `Google-Extended` does **not** remove you from AI Overviews — that controls Gemini training. AI
  Overviews eligibility follows Googlebot access and standard snippet controls (`nosnippet`, `max-snippet`,
  `data-nosnippet`). Using `nosnippet` to opt out of AI Overviews also kills your normal search snippets.

## ChatGPT (Search + browsing)

**Retrieval:** a partner web index plus OpenAI's own crawling. `OAI-SearchBot` builds the search index;
`ChatGPT-User` fetches when a user or agent explicitly requests a URL; `GPTBot` is the training crawler and is
*not* what gets you into search results.

**Behavior:** favors established, authoritative, and official/manufacturer domains. Brand-name recognition from
parametric knowledge is unusually influential here — ChatGPT will name well-known brands even without retrieving
them, which means presence rate for incumbents is inflated and challengers must win on retrieval.

**Notable 2026 shift:** user-generated content (Reddit, Quora) fell out of ChatGPT's top-cited domains after
platform changes in late 2025, dropping to a very small share of citations — while remaining dominant on other
engines. Do not assume a Reddit strategy pays off on ChatGPT; verify in your baseline.

**Implications:**
- Does **not** meaningfully parse your JSON-LD. Semantic HTML and clean prose do the work.
- No JavaScript execution. SSR is mandatory.
- Your own domain, docs, and official presence carry more weight here than on Perplexity.
- Getting into well-established publisher and directory content is the main off-site lever.

## Perplexity

**Retrieval:** its own crawler (`PerplexityBot`) plus partner search infrastructure; `Perplexity-User` handles
user-triggered fetches. Cites aggressively and visibly — usually the easiest surface on which to *see* your
citation status.

**Behavior:** mentions more distinct brands per answer than other engines, leans on YouTube and community
content, and rewards recency strongly. Its citation-dense format means a well-structured comparison table or
listicle passage is very likely to be pulled.

**Implications:**
- Highest ROI from listicles, comparison content, and video.
- Freshness is heavily weighted; stale content decays fast here.
- Because it cites more sources per answer, it is the best surface for a challenger brand to get an early foothold.

## Claude (web search)

**Retrieval:** `Claude-SearchBot` for the search index, `ClaudeBot` for training, `Claude-User` for
user-triggered fetches. Conservative citation behavior; favors primary and technical sources — documentation,
specs, papers, analyst material — over marketing pages.

**Implications:** invest in real technical documentation and primary-source material. Marketing copy performs
comparatively poorly here.

## Gemini

**Retrieval:** Google infrastructure, including the Web Rendering Service — the **one major surface that renders
JavaScript**. Grounded in Google Search for factual queries. Optimize as for Google, and remember Gemini is the
exception that can see your CSR content (which is a trap: if it works in Gemini, do not conclude the site is fine).

## Microsoft Copilot

**Retrieval:** Bing index. Bing indexation is therefore a prerequisite — check Bing Webmaster Tools, which is a
distinct and frequently neglected pipeline from Google Search Console. Exhibits the most extreme citation
concentration of the major engines: a small number of domains take most citations, so breaking in is hard and
the payoff per win is large.

## Grok

**Retrieval:** web plus real-time X/Twitter content, weighted heavily toward the latter for anything current.

**Implications:** the only major surface where an active, credible presence on X measurably moves visibility.
Founder/engineer accounts posting substantive technical content, and third parties discussing the product on X,
are the levers. Recency dominates.

---

## Per-surface priority cheat sheet

| If the gap is on... | Do this first |
|---|---|
| Google AI Mode / Overviews | Sub-query coverage pages, structured data, freshness, deep-page quality |
| ChatGPT | SSR, official-domain depth, established-publisher coverage |
| Perplexity | Comparison/listicle content, YouTube, recency |
| Claude | Technical docs, primary sources, specs |
| Copilot | Bing indexation first, then authority |
| Grok | X presence and third-party X discussion |
| All of them at once | It's almost certainly crawler access or JS rendering — check `aeo_audit.py` first |
