# Crawler access — the gate before everything else

If the bot can't fetch usable text, nothing else in this skill matters. Check this first, every time.

## The three classes of AI bot (the distinction most sites get wrong)

| Class | What it does | Blocking it means |
|---|---|---|
| **Training** | Collects corpora for model pretraining | Your content isn't learned; **you can still be cited in search** |
| **Search / answer** | Builds the live retrieval index the engine cites from | **You are removed from AI answers.** This is the destructive one |
| **User-triggered** | Fetches a URL because a user or agent asked for it right now | Users can't pull your page into a conversation |

The common self-inflicted wound: a team decides "we don't want AI training on our content", pastes a blanket
`Disallow` for every AI-sounding user-agent, and silently removes itself from ChatGPT, Claude, and Perplexity
answers. Training and retrieval are separable — separate them deliberately.

## User-agent table (verify against vendor docs before shipping; these change)

### OpenAI
| User-agent | Class | Notes |
|---|---|---|
| `GPTBot` | Training | Blocking does not affect ChatGPT Search eligibility |
| `OAI-SearchBot` | Search | **Required for ChatGPT Search citations** |
| `ChatGPT-User` | User-triggered | User/agent-initiated fetch |

### Anthropic
| User-agent | Class | Notes |
|---|---|---|
| `ClaudeBot` | Training | |
| `anthropic-ai` | Training | Legacy agent string |
| `Claude-SearchBot` | Search | **Required for Claude web-search citations** |
| `Claude-User` | User-triggered | |

### Perplexity
| User-agent | Class | Notes |
|---|---|---|
| `PerplexityBot` | Search | **Required for Perplexity citations** |
| `Perplexity-User` | User-triggered | |

### Google
| User-agent | Class | Notes |
|---|---|---|
| `Googlebot` | Search | Gates AI Overviews / AI Mode eligibility |
| `Google-Extended` | Training | Gemini training control **only** — does *not* remove you from AI Overviews |

### Others
| User-agent | Operator | Class |
|---|---|---|
| `Bingbot` | Microsoft | Search — gates Copilot |
| `Applebot` | Apple | Search |
| `Applebot-Extended` | Apple | Training |
| `Amazonbot` | Amazon | Search/assistant |
| `Meta-ExternalAgent` | Meta | Training/retrieval |
| `CCBot` | Common Crawl | Training corpus (feeds many models indirectly) |
| `Bytespider` | ByteDance | Training |
| `cohere-ai`, `YouBot`, `Diffbot`, `Timpibot` | various | Mixed |

## Recommended robots.txt

**Maximum AI visibility** (the default recommendation unless the user has a content-licensing position):

```
User-agent: *
Allow: /

# Explicitly welcome retrieval + training. Sitemap below.
Sitemap: https://example.com/sitemap.xml
```

Blanket-allow is genuinely the best AEO posture. Enumerate bots only when you need to *differentiate*.

**Allow answers, refuse training** (a legitimate publisher stance — costs you parametric familiarity, keeps
citations):

```
User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: Bytespider
Disallow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Claude-User
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: *
Allow: /

Sitemap: https://example.com/sitemap.xml
```

Explain the tradeoff before recommending this: training exclusion reduces the chance the model *knows* the brand
unprompted, which is exactly the parametric familiarity that drives presence rate for incumbents.

### robots.txt gotchas that silently break things

- **First-match-wins per agent group.** A specific `User-agent: GPTBot` block means GPTBot ignores the
  `User-agent: *` group entirely — including its `Allow` rules. Repeat what you need in each group.
- **A `Disallow: /` under `*` applies to every bot without its own group.** Newly launched crawlers inherit it.
- **`Crawl-delay` is ignored by most AI crawlers.** Rate-limit at the edge instead if you need to.
- **Blocking `/api/`, `/_next/`, or asset paths** can break content that references them; check that the blocked
  paths aren't serving user-visible content.
- **A staging `robots.txt` shipped to production** is a top-5 cause of total invisibility. Diff it on deploy.

## The CDN / WAF layer — where blocks actually happen

robots.txt is often clean while the edge returns 403. Check all of these:

- **Cloudflare**: the AI Scrapers/Crawlers toggle, Bot Fight Mode, "block AI bots" managed rules, Super Bot Fight
  Mode. Several of these are on by default on some plans and block retrieval bots wholesale.
- **Akamai / Fastly / AWS WAF**: bot-management rulesets with AI-crawler categories.
- **Vercel / Netlify**: bot protection and firewall rules.
- **Rate limiting**: AI crawlers can burst hard; aggressive limits produce 429s that look like intermittent
  invisibility and are miserable to diagnose.
- **Geo-blocking**: crawlers egress from specific regions; a country block can exclude them.
- **Cookie walls / interstitials / age gates**: bots see the wall, not the content.

**Verify, don't assume:**

```bash
curl -sI -A "OAI-SearchBot/1.0; +https://openai.com/searchbot" https://example.com/page
curl -sI -A "PerplexityBot/1.0; +https://perplexity.ai/perplexitybot" https://example.com/page
curl -sI -A "Claude-SearchBot/1.0" https://example.com/page
curl -sI -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" https://example.com/page
```

Every one must return `200` with real HTML. Compare byte counts against a browser UA — a large discrepancy means
bot-specific treatment.

## JavaScript rendering — the big one

**As of 2026, no major AI crawler executes JavaScript.** GPTBot, ClaudeBot, and PerplexityBot fetch raw HTML,
extract, and move on. They download JS files in a minority of requests and never execute them. There is no
render queue and no second attempt. The single exception is Gemini, which uses Googlebot's Web Rendering Service.

**The test that settles it**, for any page:

```bash
curl -s https://example.com/page | python3 -c "import sys,re; h=sys.stdin.read(); t=re.sub(r'<[^>]+>',' ',re.sub(r'(?is)<(script|style|noscript)[^>]*>.*?</\1>',' ',h)); print(len(' '.join(t.split())))"
```

If the visible character count is a few hundred while the rendered page shows thousands of words, the content is
client-rendered and invisible to answer engines. `scripts/aeo_audit.py` does this automatically and flags
`render_dependency`.

**Fixes, in order of preference:**

1. **SSG** — static generation at build time. Fastest, most reliable, best for docs/marketing.
2. **SSR** — server rendering per request. Right for personalized or frequently changing pages.
3. **ISR / hybrid** — Next.js-style incremental regeneration. Good middle ground.
4. **Prerendering for bots** — serving a prerendered snapshot to crawlers. Acceptable *only* when the content is
   identical to what users see. Same content = fine and standard practice; different content = cloaking.
5. **`<noscript>` fallback** — a weak partial mitigation, better than nothing for critical text.

Framework-specific traps: content loaded via `useEffect` after mount is invisible; client-side routed pages
without server routes 404 for bots; tab and accordion content hidden behind `display:none` is at least present in
HTML (fine) but content injected on click is not (invisible); infinite scroll hides everything past the first page.

## Verify with server logs, not hope

The only ground truth is your access logs. Confirm that retrieval bots fetch, get 200s, and reach your important
pages:

```bash
grep -Ei 'OAI-SearchBot|PerplexityBot|Claude-SearchBot|ChatGPT-User|GPTBot|ClaudeBot' access.log \
  | awk '{print $9}' | sort | uniq -c | sort -rn      # status code distribution

grep -Ei 'OAI-SearchBot|PerplexityBot|Claude-SearchBot' access.log \
  | awk '{print $7}' | sort | uniq -c | sort -rn | head -40   # most-fetched paths
```

What you're looking for: are the bots present at all; are they getting 200s rather than 403/429/404; and are they
reaching your money pages or just the homepage. "Zero AI crawler hits in 30 days" is a complete diagnosis on its own.

## Other retrievability basics

- **Sitemap** submitted to Google Search Console **and Bing Webmaster Tools** (Bing gates Copilot and feeds
  several engines; teams routinely set up Google only).
- **Stable, readable URLs.** No session IDs, no required query parameters for content.
- **Correct canonicals.** A canonical pointing elsewhere tells engines to cite the other page instead.
- **HTTP 200, not soft-404s.** Error pages returning 200 poison the index.
- **Short redirect chains.** Some crawlers follow few or no hops.
- **Reasonable TTFB.** Crawlers time out; slow pages get sampled less.
- **`llms.txt`** — see `references/06-evidence-ledger.md` for honest expectations. Ship it, don't oversell it.
