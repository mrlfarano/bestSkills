#!/usr/bin/env python3
"""AEO on-site audit: crawl a site the way a non-JavaScript AI crawler does and score it.

Scores four on-site pillars. Off-site consensus is deliberately NOT scored here -- it cannot be
measured by fetching your own domain. Use scripts/score_runs.py for that half.

  Retrievability  35   Can the bot get usable text at all? (binary gates live here)
  Chunks          30   Is the text extractable as standalone answers?
  Entity          18   Can the engine resolve and trust the entity?
  Evidence        17   Freshness, authorship, sourcing

Usage:
  python3 aeo_audit.py --url https://example.com
  python3 aeo_audit.py --url https://example.com --crawl 40 --out audit.json --report audit.md
  python3 aeo_audit.py --url https://example.com --check-bots     # live per-UA fetch test
"""

import argparse
import json
import os
import re
import sys
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aeolib import (  # noqa: E402
    AI_BOTS, CRITICAL_SEARCH_BOTS, SPA_MARKERS, ANAPHORA, QUESTION_STARTS, VAGUE_HEADINGS,
    bar, chunk_document, fetch, flatten_jsonld, jsonld_types, normalize_url, parse_html,
    parse_robots, pct, robots_verdict, same_host, sentences, words,
)

BOT_UA_STRINGS = {
    "OAI-SearchBot": "Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)",
    "PerplexityBot": "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
    "Claude-SearchBot": "Mozilla/5.0 (compatible; Claude-SearchBot/1.0; +https://www.anthropic.com/claude-searchbot)",
    "GPTBot": "Mozilla/5.0 (compatible; GPTBot/1.1; +https://openai.com/gptbot)",
    "Googlebot": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Bingbot": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
}


# --------------------------------------------------------------------------- site level

def audit_robots(root):
    base = "{0.scheme}://{0.netloc}".format(urllib.parse.urlparse(root))
    res = fetch(base + "/robots.txt")
    out = {"url": base + "/robots.txt", "status": res["status"], "exists": False,
           "sitemaps": [], "bots": [], "blocked_search_bots": [], "blocked_training_bots": [],
           "raw": ""}
    if res["status"] != 200 or not res["body"].strip():
        # No robots.txt means everything is allowed -- that is fine, not a failure.
        out["note"] = "No robots.txt found. All crawlers allowed by default."
        return out
    out["exists"] = True
    out["raw"] = res["body"][:4000]
    groups = parse_robots(res["body"])
    out["sitemaps"] = re.findall(r"(?im)^\s*sitemap:\s*(\S+)", res["body"])
    for bot, operator, cls in AI_BOTS:
        v = robots_verdict(groups, bot)
        v["operator"] = operator
        v["class"] = cls
        out["bots"].append(v)
        if not v["allowed"]:
            if bot in CRITICAL_SEARCH_BOTS:
                out["blocked_search_bots"].append(bot)
            elif cls == "training":
                out["blocked_training_bots"].append(bot)
    return out


def audit_sitemap(root, robots):
    base = "{0.scheme}://{0.netloc}".format(urllib.parse.urlparse(root))
    candidates = list(robots.get("sitemaps") or []) or [base + "/sitemap.xml"]
    for url in candidates[:3]:
        res = fetch(url)
        if res["status"] == 200 and "<" in res["body"]:
            locs = re.findall(r"(?is)<loc>\s*(.*?)\s*</loc>", res["body"])
            return {"url": url, "found": True, "entries": len(locs), "sample": locs[:5],
                    "is_index": "<sitemapindex" in res["body"].lower()}
    return {"url": candidates[0] if candidates else None, "found": False, "entries": 0}


def audit_llms_txt(root):
    base = "{0.scheme}://{0.netloc}".format(urllib.parse.urlparse(root))
    res = fetch(base + "/llms.txt")
    return {"found": res["status"] == 200 and bool(res["body"].strip()),
            "bytes": len(res["body"] or "")}


def check_bots_live(url):
    """Fetch the same URL as each bot UA. Catches WAF/CDN blocks robots.txt won't show."""
    results = []
    baseline = fetch(url)
    base_len = len(baseline["body"] or "")
    for bot, ua in BOT_UA_STRINGS.items():
        r = fetch(url, ua=ua)
        blen = len(r["body"] or "")
        results.append({
            "bot": bot, "status": r["status"], "bytes": blen, "error": r["error"],
            "baseline_bytes": base_len,
            "size_delta_pct": pct(abs(blen - base_len), base_len) if base_len else 0.0,
            "ok": r["status"] == 200 and blen > 0.5 * max(base_len, 1),
        })
    return results


# --------------------------------------------------------------------------- page level

def analyse_page(url, res):
    p = parse_html(res["body"])
    html = res["body"] or ""
    text = " ".join(
        n[2] if n[0] == "h" else n[1] for n in p.stream if not n[-1]
    ).strip()
    all_text = " ".join(n[2] if n[0] == "h" else n[1] for n in p.stream).strip()
    wc = len(words(text))
    total_wc = len(words(all_text))

    spa = [name for marker, name in SPA_MARKERS if marker in html]
    html_len = len(html)
    text_ratio = pct(len(all_text), html_len) if html_len else 0.0
    # Render dependency: a big HTML payload with almost no text, plus a framework root.
    render_dependent = bool(total_wc < 200 and html_len > 2000 and (spa or text_ratio < 3))

    headings = [(n[1], n[2]) for n in p.stream if n[0] == "h" and not n[3]]
    h1s = [t for lvl, t in headings if lvl == 1]
    subs = [t for lvl, t in headings if lvl in (2, 3)]
    q_shaped = [t for t in subs if t.lower().split()[0:1] and t.lower().split()[0] in QUESTION_STARTS]
    vague = [t for t in subs if t.strip().lower().rstrip(":?") in VAGUE_HEADINGS]

    chunks = chunk_document(p)
    body_chunks = [c for c in chunks if c["heading"] and len(words(c["body"])) >= 20]
    anaphora_bad, answer_first_ok, sized_ok = 0, 0, 0
    for c in body_chunks:
        ss = sentences(c["body"])
        first = ss[0] if ss else ""
        fw = words(first)
        low = first.lower()
        if any(low.startswith(a + " ") or low == a for a in ANAPHORA):
            anaphora_bad += 1
        if fw and len(fw) <= 70:
            answer_first_ok += 1
        n = len(words(c["body"]))
        if 100 <= n <= 400:
            sized_ok += 1

    ld = p.jsonld
    types = jsonld_types(ld)
    nodes = flatten_jsonld(ld)
    has_sameas = any(n.get("sameAs") for n in nodes)
    ld_in_html = bool(ld)

    date_mod = None
    for n in nodes:
        if n.get("dateModified"):
            date_mod = str(n["dateModified"])[:10]
            break
    if not date_mod and p.time_values:
        date_mod = str(p.time_values[0])[:10]
    if not date_mod:
        m = re.search(r"(?i)(?:last\s+updated|updated\s+on|last\s+modified)[:\s]+([A-Z][a-z]+\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})", all_text)
        if m:
            date_mod = m.group(1)

    author = None
    for n in nodes:
        a = n.get("author")
        if isinstance(a, dict) and a.get("name"):
            author = a["name"]
            break
        if isinstance(a, str) and a.strip():
            author = a.strip()
            break
    if not author:
        m = re.search(r"(?i)\bby\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})\b", all_text[:3000])
        if m:
            author = m.group(1)

    ext_links, int_links = 0, 0
    for href, _, _ in p.links:
        u = normalize_url(res["url"], href)
        if not u:
            continue
        if same_host(u, res["url"]):
            int_links += 1
        else:
            ext_links += 1

    imgs_no_alt = sum(1 for _, alt in p.images if not (alt or "").strip())
    stat_sentences = [s for s in sentences(text) if re.search(r"\d+(?:\.\d+)?\s*(?:%|percent|x\b)", s)]
    sourced_stats = sum(1 for s in stat_sentences
                        if re.search(r"(?i)\b(19|20)\d{2}\b|\b(?:according to|survey|study|report|source|per )\b", s))

    return {
        "url": res["url"], "status": res["status"], "elapsed_ms": res["elapsed_ms"],
        "redirects": res["redirects"], "error": res["error"],
        "title": p.title, "title_len": len(p.title),
        "meta_description": p.meta.get("description", ""),
        "canonical": p.canonical, "lang": p.lang,
        "robots_meta": p.meta.get("robots", ""),
        "word_count": wc, "total_word_count": total_wc,
        "html_bytes": html_len, "text_ratio_pct": text_ratio,
        "render_dependent": render_dependent, "spa_markers": spa,
        "noscript_blocks": p.counts["noscript"],
        "h1_count": len(h1s), "h1": h1s[0] if h1s else "",
        "subheadings": len(subs), "question_headings": len(q_shaped), "vague_headings": vague,
        "chunks": len(body_chunks),
        "chunk_anaphora_breaks": anaphora_bad,
        "chunk_answer_first": answer_first_ok,
        "chunk_well_sized": sized_ok,
        "tables": p.counts["table"], "lists": p.counts["ul"] + p.counts["ol"],
        "list_items": p.counts["li"],
        "jsonld_present": ld_in_html, "jsonld_types": sorted(types), "jsonld_sameas": has_sameas,
        "date_modified": date_mod, "author": author,
        "internal_links": int_links, "external_links": ext_links,
        "images": len(p.images), "images_missing_alt": imgs_no_alt,
        "stat_sentences": len(stat_sentences), "sourced_stats": sourced_stats,
    }


def crawl(root, limit):
    seen, queue, pages = set(), [root], []
    while queue and len(pages) < limit:
        url = queue.pop(0)
        if url in seen:
            continue
        seen.add(url)
        res = fetch(url)
        if res["error"] and res["status"] is None:
            pages.append({"url": url, "status": None, "error": res["error"], "skipped": True})
            continue
        page = analyse_page(url, res)
        pages.append(page)
        if len(pages) >= limit:
            break
        p = parse_html(res["body"])
        for href, _, _ in p.links:
            u = normalize_url(res["url"], href)
            if not u or u in seen or not same_host(u, root):
                continue
            if re.search(r"\.(png|jpe?g|gif|svg|webp|pdf|zip|css|js|ico|woff2?|mp4)(\?|$)", u, re.I):
                continue
            if u not in queue:
                queue.append(u)
    return pages


# --------------------------------------------------------------------------- scoring

def score(site, pages):
    good = [p for p in pages if not p.get("skipped") and p.get("status") == 200]
    n = max(1, len(good))
    findings = []

    def add(sev, pillar, msg, fix):
        findings.append({"severity": sev, "pillar": pillar, "finding": msg, "fix": fix})

    # --- Retrievability (35)
    r = 35.0
    blocked = site["robots"]["blocked_search_bots"]
    if blocked:
        r -= 25
        add("critical", "retrievability",
            "robots.txt blocks search/answer crawlers: %s" % ", ".join(blocked),
            "Allow these agents. Blocking them removes you from those engines' answers entirely. "
            "Blocking training bots is a separate, legitimate choice -- see references/02-crawler-access.md.")
    rendered = [p for p in good if p.get("render_dependent")]
    if rendered:
        share = pct(len(rendered), n)
        r -= min(20.0, 20.0 * share / 100.0 + 6)
        add("critical", "retrievability",
            "%d/%d pages (%.0f%%) have almost no text in raw HTML (client-rendered): %s"
            % (len(rendered), n, share, ", ".join(p["url"] for p in rendered[:3])),
            "No major AI crawler executes JavaScript. Move to SSR/SSG/prerendering so content "
            "is in the initial HTML response.")
    errs = [p for p in pages if p.get("status") not in (200, None) or p.get("skipped")]
    if errs:
        r -= min(6.0, 1.5 * len(errs))
        add("high", "retrievability", "Broken or unreachable URLs: %d" % len(errs),
            "Fix broken URLs; crawlers rarely retry.")
    if not site["sitemap"]["found"]:
        r -= 3
        add("medium", "retrievability", "No XML sitemap found",
            "Publish a sitemap and submit to Google Search Console AND Bing Webmaster Tools "
            "(Bing gates Copilot).")
    slow = [p for p in good if (p.get("elapsed_ms") or 0) > 3000]
    if slow:
        r -= 2
        add("low", "retrievability", "Pages slower than 3s to respond: %d" % len(slow),
            "Crawlers time out and sample slow sites less often.")
    thin = [p for p in good if p.get("total_word_count", 0) < 300 and not p.get("render_dependent")]
    if thin:
        r -= min(4.0, 0.5 * len(thin))
        add("medium", "retrievability", "Pages under 300 words of text: %d" % len(thin),
            "Thin pages rarely produce a competitive passage.")
    for p in good:
        if "noindex" in (p.get("robots_meta") or "").lower():
            r -= 4
            add("critical", "retrievability", "noindex meta robots on %s" % p["url"],
                "Remove noindex if this page should be citable.")
            break
    live = site.get("bot_checks") or []
    bad_live = [b for b in live if not b["ok"]]
    if bad_live:
        r -= min(10.0, 3.0 * len(bad_live))
        add("critical", "retrievability",
            "Bot-specific fetch failures (WAF/CDN): %s"
            % ", ".join("%s->%s" % (b["bot"], b["status"]) for b in bad_live),
            "Your edge is treating AI crawlers differently from browsers. Check Cloudflare "
            "AI-crawler rules, bot management, and rate limits.")

    # --- Chunks (30)
    c = 30.0
    tot_chunks = sum(p.get("chunks", 0) for p in good)
    if tot_chunks == 0:
        c -= 18
        add("critical", "chunks", "No H2/H3 section structure detected across crawled pages",
            "Split content under question-shaped H2s. Retrieval works on passages, not pages.")
    else:
        ana = sum(p.get("chunk_anaphora_breaks", 0) for p in good)
        af = sum(p.get("chunk_answer_first", 0) for p in good)
        sz = sum(p.get("chunk_well_sized", 0) for p in good)
        ana_pct, af_pct, sz_pct = pct(ana, tot_chunks), pct(af, tot_chunks), pct(sz, tot_chunks)
        c -= 10.0 * (ana_pct / 100.0)
        c -= 8.0 * (1 - af_pct / 100.0)
        c -= 4.0 * (1 - sz_pct / 100.0)
        if ana_pct > 15:
            add("high", "chunks", "%.0f%% of sections open with a pronoun or connective" % ana_pct,
                "Start each section with the explicit subject. The model receives the chunk without "
                "the paragraph before it, so 'It supports...' is uncitable.")
        if af_pct < 70:
            add("high", "chunks", "Only %.0f%% of sections lead with a short direct answer" % af_pct,
                "Put a 40-60 word direct answer first, before context or narrative.")
        if sz_pct < 50:
            add("medium", "chunks", "Only %.0f%% of sections are 100-400 words" % sz_pct,
                "Split multi-concept sections; merge stubs. One concept per chunk.")
    subs = sum(p.get("subheadings", 0) for p in good)
    qs = sum(p.get("question_headings", 0) for p in good)
    if subs and pct(qs, subs) < 20:
        c -= 4
        add("medium", "chunks", "Only %.0f%% of subheadings are question-shaped" % pct(qs, subs),
            "Rewrite headings to match query phrasing: 'What is X?', 'How much does X cost?'")
    vague = [v for p in good for v in p.get("vague_headings", [])]
    if vague:
        c -= min(3.0, 0.5 * len(set(vague)))
        add("low", "chunks", "Vague headings retrieve for nothing: %s"
            % ", ".join(sorted(set(vague))[:6]),
            "Replace with specific, question-shaped headings.")
    if sum(p.get("tables", 0) + p.get("lists", 0) for p in good) == 0:
        c -= 3
        add("medium", "chunks", "No tables or lists found",
            "Comparison tables and step lists are extracted near-verbatim into answers.")
    multi_h1 = [p for p in good if p.get("h1_count", 0) != 1]
    if multi_h1:
        c -= 1
        add("low", "chunks", "Pages without exactly one H1: %d" % len(multi_h1),
            "One H1 per page, naming the entity and the primary intent.")

    # --- Entity (18)
    e = 18.0
    with_ld = [p for p in good if p.get("jsonld_present")]
    if not with_ld:
        e -= 8
        add("high", "entity", "No JSON-LD structured data in the initial HTML",
            "Add Organization + Product/SoftwareApplication. Real retrieval input on Google's AI "
            "surfaces; ChatGPT largely ignores it, so do this after crawl and chunk fixes.")
    else:
        types = set(t for p in good for t in p.get("jsonld_types", []))
        if not (types & {"Organization", "Corporation", "LocalBusiness"}):
            e -= 3
            add("medium", "entity", "No Organization schema found",
                "Add Organization with sameAs to LinkedIn, GitHub, Crunchbase, Wikidata.")
        if not (types & {"Product", "SoftwareApplication", "Service", "WebApplication"}):
            e -= 2
            add("medium", "entity", "No Product/SoftwareApplication schema found",
                "Describe the product as an entity with offers and featureList.")
        if not any(p.get("jsonld_sameas") for p in good):
            e -= 3
            add("medium", "entity", "No sameAs links in structured data",
                "sameAs is how you tie your entity to profiles the engines already trust.")
        if pct(len(with_ld), n) < 50:
            e -= 2
            add("low", "entity", "Only %.0f%% of pages carry JSON-LD" % pct(len(with_ld), n))
    no_canon = [p for p in good if not p.get("canonical")]
    if len(no_canon) > n / 2:
        e -= 2
        add("low", "entity", "Pages without a canonical URL: %d" % len(no_canon),
            "Missing canonicals let duplicates split the entity signal.")
    no_desc = [p for p in good if not p.get("meta_description")]
    if no_desc:
        e -= 1
        add("low", "entity", "Pages without a meta description: %d" % len(no_desc), "")
    if not any(p.get("lang") for p in good):
        e -= 1
        add("low", "entity", "No lang attribute on <html>", "Set lang for correct locale handling.")

    # --- Evidence (17)
    v = 17.0
    dated = [p for p in good if p.get("date_modified")]
    if pct(len(dated), n) < 40:
        v -= 6
        add("high", "evidence", "Only %d/%d pages expose a last-updated date" % (len(dated), n),
            "Add visible dateModified and actually keep content current. Freshness weighs heavily "
            "on Perplexity and Google surfaces.")
    authored = [p for p in good if p.get("author")]
    if pct(len(authored), n) < 30:
        v -= 5
        add("high", "evidence", "Only %d/%d pages name an author" % (len(authored), n),
            "Named authors with credentials and linked profiles. Anonymous content underperforms "
            "badly on Claude and Google surfaces.")
    if sum(p.get("external_links", 0) for p in good) < n:
        v -= 3
        add("medium", "evidence", "Very few outbound citations to primary sources",
            "Cite primary sources. Well-sourced pages get treated as well-sourced.")
    tot_stats = sum(p.get("stat_sentences", 0) for p in good)
    src_stats = sum(p.get("sourced_stats", 0) for p in good)
    if tot_stats and pct(src_stats, tot_stats) < 50:
        v -= 3
        add("medium", "evidence",
            "%.0f%% of statistics lack a year or source in the same sentence" % (100 - pct(src_stats, tot_stats)),
            "Orphan numbers get dropped. Give each: value + population + action + timeframe + source.")
    alt_missing = sum(p.get("images_missing_alt", 0) for p in good)
    if alt_missing > 5:
        v -= 1
        add("low", "evidence", "Images missing alt text: %d" % alt_missing,
            "Text in images is invisible; alt text is the only thing retrieved.")

    pillars = {
        "retrievability": round(max(0.0, r), 1),
        "chunks": round(max(0.0, c), 1),
        "entity": round(max(0.0, e), 1),
        "evidence": round(max(0.0, v), 1),
    }
    maxes = {"retrievability": 35, "chunks": 30, "entity": 18, "evidence": 17}
    order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    findings.sort(key=lambda f: order.get(f["severity"], 9))
    return {"pillars": pillars, "maxes": maxes,
            "total": round(sum(pillars.values()), 1), "findings": findings}


# --------------------------------------------------------------------------- report

def render_report(site, pages, sc):
    L = []
    good = [p for p in pages if not p.get("skipped") and p.get("status") == 200]
    L.append("# AEO on-site audit — %s\n" % site["root"])
    L.append("Fetched as a non-JavaScript crawler. Pages crawled: %d (%d OK).\n" % (len(pages), len(good)))
    L.append("## Score: %.1f / 100\n" % sc["total"])
    L.append("| Pillar | Score | |")
    L.append("|---|---|---|")
    for k, val in sc["pillars"].items():
        mx = sc["maxes"][k]
        L.append("| %s | %.1f / %d | `%s` |" % (k.title(), val, mx, bar(100 * val / mx, 16)))
    L.append("\n> Off-site consensus is not scored here — it cannot be measured from your own domain.")
    L.append("> Use `scripts/score_runs.py` for that half of the picture.\n")

    L.append("## Binary gates\n")
    blocked = site["robots"]["blocked_search_bots"]
    L.append("- **Search/answer crawlers blocked:** %s" % (", ".join(blocked) if blocked else "none — good"))
    trained = site["robots"]["blocked_training_bots"]
    if trained:
        L.append("- Training crawlers blocked (a legitimate choice, costs parametric familiarity): %s"
                 % ", ".join(trained))
    rendered = [p for p in good if p.get("render_dependent")]
    L.append("- **Client-rendered pages (invisible to AI crawlers):** %s"
             % ("%d of %d" % (len(rendered), len(good)) if rendered else "none — good"))
    L.append("- Sitemap: %s" % ("%s (%d URLs)" % (site["sitemap"]["url"], site["sitemap"]["entries"])
                                if site["sitemap"]["found"] else "not found"))
    L.append("- llms.txt: %s" % ("present" if site["llms_txt"]["found"] else
                                 "absent (no ranking impact today; 30 min of insurance for agent/IDE consumption)"))
    if site.get("bot_checks"):
        L.append("\n### Live per-bot fetch test\n")
        L.append("| Bot | Status | Bytes | vs baseline | OK |")
        L.append("|---|---|---|---|---|")
        for b in site["bot_checks"]:
            L.append("| %s | %s | %d | %.0f%% diff | %s |"
                     % (b["bot"], b["status"], b["bytes"], b["size_delta_pct"], "yes" if b["ok"] else "**NO**"))

    L.append("\n## Findings\n")
    if not sc["findings"]:
        L.append("No findings. Verify off-site consensus before declaring victory.\n")
    for f in sc["findings"]:
        L.append("### [%s] %s" % (f["severity"].upper(), f["finding"]))
        if f.get("fix"):
            L.append("**Fix:** %s\n" % f["fix"])
        else:
            L.append("")

    L.append("## Per-page summary\n")
    L.append("| URL | Words | Chunks | Q-heads | JSON-LD | Date | Author | CSR |")
    L.append("|---|---|---|---|---|---|---|---|")
    for p in good[:60]:
        L.append("| %s | %d | %d | %d/%d | %s | %s | %s | %s |" % (
            p["url"][:70], p.get("total_word_count", 0), p.get("chunks", 0),
            p.get("question_headings", 0), p.get("subheadings", 0),
            "yes" if p.get("jsonld_present") else "no",
            p.get("date_modified") or "—", (p.get("author") or "—")[:22],
            "**YES**" if p.get("render_dependent") else "no"))

    errs = [p for p in pages if p.get("skipped") or (p.get("status") not in (200, None))]
    if errs:
        L.append("\n## Errors\n")
        for p in errs[:25]:
            L.append("- `%s` — %s" % (p["url"], p.get("error") or "HTTP %s" % p.get("status")))

    L.append("\n## Next steps\n")
    L.append("1. Clear every **critical** finding first — they are binary gates.")
    L.append("2. Run `chunk_lint.py` on your top 10 commercial pages for per-section rewrites.")
    L.append("3. Baseline with `promptset.py` + `score_runs.py` before claiming any improvement.")
    return "\n".join(L)


def main():
    ap = argparse.ArgumentParser(description="AEO on-site audit (non-JS crawler simulation)")
    ap.add_argument("--url", required=True, help="Root URL to audit")
    ap.add_argument("--crawl", type=int, default=15, help="Max pages to crawl (default 15)")
    ap.add_argument("--out", help="Write JSON results here")
    ap.add_argument("--report", help="Write Markdown report here")
    ap.add_argument("--check-bots", action="store_true",
                    help="Live-fetch the root URL as each bot UA to catch WAF/CDN blocks")
    args = ap.parse_args()

    root = args.url if args.url.startswith("http") else "https://" + args.url
    print("Auditing %s (crawl limit %d)..." % (root, args.crawl), file=sys.stderr)

    robots = audit_robots(root)
    site = {
        "root": root,
        "robots": robots,
        "sitemap": audit_sitemap(root, robots),
        "llms_txt": audit_llms_txt(root),
    }
    if args.check_bots:
        print("Running live per-bot fetch test...", file=sys.stderr)
        site["bot_checks"] = check_bots_live(root)

    pages = crawl(root, args.crawl)
    print("Crawled %d pages." % len(pages), file=sys.stderr)
    sc = score(site, pages)
    result = {"site": site, "pages": pages, "score": sc}

    if args.out:
        with open(args.out, "w") as fh:
            json.dump(result, fh, indent=2)
        print("Wrote %s" % args.out, file=sys.stderr)

    report = render_report(site, pages, sc)
    if args.report:
        with open(args.report, "w") as fh:
            fh.write(report)
        print("Wrote %s" % args.report, file=sys.stderr)
    else:
        print(report)

    crit = [f for f in sc["findings"] if f["severity"] == "critical"]
    return 1 if crit else 0


if __name__ == "__main__":
    sys.exit(main())
