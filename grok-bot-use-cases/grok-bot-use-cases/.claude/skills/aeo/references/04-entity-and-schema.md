# Entity clarity, structured data, and the knowledge graph

Answer engines reason about **entities**, not strings. Before a model can recommend a product it needs to
resolve it to a stable thing with attributes: what it is, what category it belongs to, who makes it, who it's
for, and how it relates to alternatives. Entity ambiguity is a quiet, common cause of low presence rate.

## Entity consistency — free, and routinely botched

Pick one canonical name and use it identically everywhere: your site, docs, GitHub, LinkedIn, Crunchbase, G2,
press, conference bios, package registries, app stores.

Kill these:
- Name drift: "Acme Flags" / "AcmeFlags" / "Acme Feature Flags" / "Acme" used interchangeably.
- Category drift: "feature flag platform" on the homepage, "release orchestration suite" in the docs,
  "progressive delivery layer" in the pitch deck. **Pick the category people actually search**, and repeat it.
- Description drift: a different one-liner on every profile.

Write one canonical block and reuse it verbatim across every property:

```
Acme Flags is an open-source feature flag platform for engineering teams that want to deploy code
without releasing it. Founded 2021, headquartered in Berlin. Self-hosted or managed.
```

Verbatim reuse across independent domains is a strong corroboration signal — the model sees the same facts
repeated by many sources and treats them as settled.

## Disambiguation

If the brand name collides with something better known (a common word, another company, a person), you must
work harder: always pair name + category in the same sentence, publish a clear "What is X?" page, and get the
entity into structured databases. Check what the engines currently think by asking each one "What is X?" cold —
if you get the wrong entity back, disambiguation is your top priority and no amount of content will fix it.

## External identity anchors (`sameAs` targets)

Rank-ordered by how much engines lean on them:

1. **Wikipedia / Wikidata** — the strongest anchor by a wide margin. Wikipedia has a real notability bar; do not
   attempt a promotional article, it will be deleted and the domain remembered. **Wikidata has a much lower bar**
   and is often achievable: create a properly sourced item with `instance of`, `industry`, official website,
   founding date, and identifiers. This is underrated and cheap.
2. **Crunchbase** — widely ingested for company facts.
3. **LinkedIn company page** — heavily cited across engines.
4. **GitHub organization** — critical for developer tools; the README is frequently retrieved directly.
5. **G2 / Capterra / TrustRadius / Product Hunt** — category placement plus review corroboration.
6. **Package registries** (npm, PyPI, Docker Hub, Maven) — for developer products, the registry description is
   often what a model retrieves first.
7. **Stack Overflow tag**, docs directories, cloud marketplaces (AWS/Azure/GCP), app stores.

All of these should appear in `sameAs`, and each should carry the same canonical description.

---

## Schema.org JSON-LD

**Calibrate expectations honestly before spending time here.** Structured data is a real retrieval input on
Google's AI surfaces, which consume it directly. ChatGPT and most non-Google engines largely do not parse your
JSON-LD; they read the rendered text. Claims of "+40% citations from schema" come from small vendor tests and
Google-surface rich-result studies — treat them as directional, not as a promise.

Verdict: **schema is cheap, correct, and worth shipping — but it is not the lever that fixes a stalled ChatGPT
presence rate.** Do it after crawlability and chunk architecture, not before.

### Organization — sitewide, on the homepage

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://example.com/#organization",
  "name": "Acme Flags",
  "alternateName": "Acme Flags Inc.",
  "url": "https://example.com",
  "logo": "https://example.com/logo.png",
  "description": "Acme Flags is an open-source feature flag platform for engineering teams that want to deploy code without releasing it.",
  "foundingDate": "2021-03-01",
  "email": "hello@example.com",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Berlin",
    "addressCountry": "DE"
  },
  "sameAs": [
    "https://www.wikidata.org/wiki/Q000000",
    "https://www.linkedin.com/company/acmeflags",
    "https://github.com/acmeflags",
    "https://www.crunchbase.com/organization/acmeflags",
    "https://www.g2.com/products/acme-flags",
    "https://x.com/acmeflags"
  ]
}
```

### SoftwareApplication — the product page

```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "@id": "https://example.com/#product",
  "name": "Acme Flags",
  "applicationCategory": "DeveloperApplication",
  "applicationSubCategory": "Feature Flag Management",
  "operatingSystem": "Web, Linux, macOS, Windows",
  "description": "Open-source feature flag platform with percentage rollouts, targeting rules, and instant kill switches.",
  "softwareVersion": "4.2.0",
  "url": "https://example.com",
  "publisher": { "@id": "https://example.com/#organization" },
  "offers": [
    {
      "@type": "Offer",
      "name": "Free",
      "price": "0",
      "priceCurrency": "USD",
      "description": "Self-hosted, unlimited flags, community support"
    },
    {
      "@type": "Offer",
      "name": "Team",
      "price": "49",
      "priceCurrency": "USD",
      "priceSpecification": {
        "@type": "UnitPriceSpecification",
        "price": "49",
        "priceCurrency": "USD",
        "unitText": "seat per month"
      }
    }
  ],
  "featureList": [
    "Percentage rollouts",
    "Attribute-based targeting",
    "Instant kill switch",
    "Audit log and change history",
    "SDKs for JavaScript, Python, Go, Java, Ruby"
  ],
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.6",
    "reviewCount": "212"
  }
}
```

**Only include `aggregateRating` if the ratings are real and verifiable on a public source.** Fabricated ratings
are both a policy violation and an entity-trust disaster.

### Article / TechArticle — content pages

```json
{
  "@context": "https://schema.org",
  "@type": "TechArticle",
  "headline": "How to roll out a feature to 5% of users",
  "datePublished": "2026-01-14",
  "dateModified": "2026-08-22",
  "author": {
    "@type": "Person",
    "name": "Dana Reyes",
    "jobTitle": "Staff Engineer",
    "url": "https://example.com/authors/dana-reyes",
    "sameAs": ["https://github.com/danareyes", "https://www.linkedin.com/in/danareyes"]
  },
  "publisher": { "@id": "https://example.com/#organization" },
  "about": { "@id": "https://example.com/#product" },
  "mentions": [
    { "@type": "Thing", "name": "Progressive delivery" },
    { "@type": "SoftwareApplication", "name": "LaunchDarkly" }
  ]
}
```

`about` and `mentions` are underused and directly express entity relationships — exactly what a knowledge graph
wants.

### FAQPage — use with judgment

`FAQPage` markup still helps Google understand Q&A structure even though rich-result display was curtailed, and
it maps cleanly onto the chunk model. Only mark up questions that are genuinely on the page and genuinely asked.

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [{
    "@type": "Question",
    "name": "Is Acme Flags free?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "Acme Flags is free and open source when self-hosted, with unlimited flags and community support. The managed cloud version starts at $49 per seat per month."
    }
  }]
}
```

### Also worth shipping

`BreadcrumbList` (site structure), `HowTo` (procedures), `Product` + `Offer` (ecommerce), `Dataset` (public
data), `VideoObject` (with `transcript` — helps a lot on Perplexity), `Person` (author identity pages).

### Wire entities together with `@id`

Use stable `@id` values and cross-reference them (`publisher`, `about`, `isPartOf`) so the graph is connected
rather than a pile of unrelated blocks. This is the difference between markup and an actual entity graph.

## Validation

- Google Rich Results Test and Schema.org validator — both, they catch different things.
- Confirm the JSON-LD is in the **initial HTML**. Schema injected by JavaScript or by a tag manager is invisible
  to non-rendering crawlers, which defeats the purpose.
- Keep markup consistent with visible page content. Divergence is a spam signal.

## E-E-A-T signals that feed entity trust

- **Named authors with real credentials**, linked to author pages with `sameAs` to their professional profiles.
  Anonymous or "Admin"-bylined content underperforms badly on Claude and Google surfaces.
- **Visible `dateModified`** and content that actually changed. Freshness weighs heavily on Perplexity and Google.
- **Outbound citations to primary sources.** Engines are trained on the shape of well-sourced writing; pages that
  cite well get treated as well-sourced.
- **A real About page** with team, address, and history. Thin or absent About pages depress trust for the whole domain.
- **Original data.** Publishing your own benchmark, survey, or dataset creates something only you can be cited
  for — the most durable AEO asset there is, and the one most likely to be quoted with attribution.
