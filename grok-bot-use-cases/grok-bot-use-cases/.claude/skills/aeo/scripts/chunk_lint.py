#!/usr/bin/env python3
"""Chunk-extractability linter: score each H2/H3 section as a standalone retrievable answer.

Answer engines hand the model ONE passage without the surrounding page. This lints for the
things that make a passage uncitable in isolation, and emits concrete rewrites.

Usage:
  python3 chunk_lint.py --url https://example.com/docs/page
  python3 chunk_lint.py --path 'content/**/*.md' --entity "Acme Flags" --category "feature flag platform"
  python3 chunk_lint.py --path README.md --json out.json --min-score 70
"""

import argparse
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aeolib import (  # noqa: E402
    ANAPHORA, QUESTION_STARTS, VAGUE_HEADINGS, bar, chunk_document, chunk_markdown,
    fetch, parse_html, sentences, words,
)

FILLER = [
    "in today's world", "in the modern era", "it is important to note",
    "when it comes to", "at the end of the day", "needless to say",
    "in order to", "the fact that", "it should be noted", "as we all know",
    "in this article", "in this post", "we will explore", "let's dive in",
    "unlock the power", "take your", "to the next level", "game-changer",
    "revolutionize", "seamlessly", "cutting-edge", "best-in-class",
    "empowering", "leverage the power",
]

WEIGHTS = {
    "anaphora": 22, "answer_first": 22, "entity": 14, "heading": 14,
    "size": 10, "definition": 8, "stats": 7, "filler": 3,
}

# A chunk with a fatal defect should not score well just because everything else passed.
SEVERITY_CAPS = {"critical": 50.0, "high2": 68.0, "high1": 80.0}

# Only sentences making a *claim* count as statistics needing provenance. Illustrative
# numbers ("bucket users at 5%") are not claims and must not be flagged.
CLAIM_VERBS = (
    r"(?:improv|increas|decreas|reduc|cut|grew|grow|rose|fell|drop|boost|save|saw|"
    r"achiev|deliver|report|measur|outperform|faster|slower|cheaper|higher|lower|"
    r"more|less|up to|as much as|average|median|typical)"
)


def lint_chunk(chunk, entity=None, category=None):
    heading = (chunk.get("heading") or "").strip()
    body = chunk.get("body") or ""
    ss = sentences(body)
    first = ss[0] if ss else ""
    wcount = len(words(body))
    issues = []
    scores = {}

    def issue(sev, key, msg, fix):
        issues.append({"severity": sev, "check": key, "issue": msg, "fix": fix})

    # 1. Anaphora at the chunk boundary -- the single most damaging defect.
    low = first.lower().strip()
    hit = None
    for a in sorted(ANAPHORA, key=len, reverse=True):
        if low.startswith(a + " ") or low.startswith(a + ",") or low == a:
            hit = a
            break
    if hit:
        scores["anaphora"] = 0.0
        subj = entity or "the subject"
        issue("critical", "anaphora",
              "Opens with '%s' — the referent is in a chunk the model never receives." % hit,
              "Replace the opening '%s' with the explicit noun. e.g. \"%s %s\""
              % (hit, subj, re.sub(r"^\W*\w+\W*", "", first)[:70]))
    else:
        scores["anaphora"] = 1.0

    # 2. Answer-first.
    fw = len(words(first))
    if not first:
        scores["answer_first"] = 0.0
        issue("critical", "answer_first", "Section has no body text.",
              "Add a 40-60 word direct answer, or delete the empty heading.")
    elif fw > 60:
        scores["answer_first"] = 0.3
        issue("high", "answer_first",
              "First sentence is %d words — too long to be lifted as an answer." % fw,
              "Lead with one 15-30 word sentence that answers the heading directly, then elaborate.")
    elif fw < 6:
        scores["answer_first"] = 0.5
        issue("medium", "answer_first", "First sentence is only %d words — too thin to stand alone." % fw,
              "Open with a complete, self-contained claim.")
    else:
        scores["answer_first"] = 1.0
        # Narrative lead-in check: answer buried after setup.
        if re.match(r"(?i)^(in|over|for|as|while|when|although|before|after|since|throughout|many|most|some|there (is|are)|we|our|today)\b", first) \
                and len(ss) > 1 and not re.search(r"\bis\b|\bare\b|\bprovides\b|\ballows\b|\bsupports\b|\bcosts?\b", first):
            scores["answer_first"] = 0.6
            issue("medium", "answer_first",
                  "Opens with narrative setup rather than the answer.",
                  "Move the direct answer to sentence one. Setup, if needed, goes after.")

    # 3. Entity completeness.
    blow = body.lower()
    has_entity = (entity.lower() in blow) if entity else None
    has_category = (category.lower() in blow) if category else None
    if entity and not has_entity:
        scores["entity"] = 0.2 if not category or not has_category else 0.5
        issue("high", "entity", "Chunk never names '%s'." % entity,
              "Name the product explicitly at least once — the page title does not travel with the chunk.")
    elif category and not has_category:
        scores["entity"] = 0.7
        issue("medium", "entity", "Chunk never names the category '%s'." % category,
              "State the category once so the passage is retrievable for unbranded queries.")
    else:
        scores["entity"] = 1.0
    acronyms = set(re.findall(r"\b([A-Z]{2,6})\b", body)) - {"API", "URL", "HTTP", "HTML", "JSON", "SDK", "CSS", "SQL"}
    if acronyms and wcount > 40:
        undefined = [a for a in acronyms if "(%s)" % a not in body]
        if len(undefined) >= 2:
            scores["entity"] = min(scores["entity"], 0.8)
            issue("low", "entity", "Undefined acronyms: %s" % ", ".join(sorted(undefined)[:5]),
                  "Expand on first use inside this chunk.")

    # 4. Heading shape.
    hl = heading.lower().rstrip(":?").strip()
    if not heading:
        scores["heading"] = 0.3
        issue("medium", "heading", "Chunk has no heading.",
              "Every retrievable section needs a question-shaped heading.")
    elif hl in VAGUE_HEADINGS:
        scores["heading"] = 0.0
        issue("critical", "heading", "Heading '%s' is generic — this section retrieves for nothing." % heading,
              "Rewrite as the question this section answers, e.g. 'What is %s?'" % (entity or "X"))
    elif heading.split()[0].lower() in QUESTION_STARTS:
        scores["heading"] = 1.0
    elif len(words(heading)) <= 2:
        scores["heading"] = 0.5
        issue("medium", "heading", "Heading '%s' is very short and unspecific." % heading,
              "Add the entity and the intent: 'How much does %s cost?'" % (entity or "X"))
    else:
        scores["heading"] = 0.75
        issue("low", "heading", "Heading '%s' is not question-shaped." % heading,
              "Question-shaped headings match how queries are phrased.")

    # 5. Size.
    if wcount < 25:
        scores["size"] = 0.0
    elif wcount < 50:
        scores["size"] = 0.3
        issue("medium", "size", "Only %d words — too thin to rank as a passage." % wcount,
              "Expand to 150-350 words, or merge into an adjacent section.")
    elif wcount < 100:
        scores["size"] = 0.7
        issue("low", "size", "%d words — slightly thin." % wcount, "Aim for 150-350 words per concept.")
    elif wcount <= 400:
        scores["size"] = 1.0
    elif wcount <= 600:
        scores["size"] = 0.6
        issue("medium", "size", "%d words — likely covers multiple concepts." % wcount,
              "Split at concept boundaries so each chunk has one focused embedding.")
    else:
        scores["size"] = 0.3
        issue("high", "size", "%d words — far too long; the embedding will match nothing precisely." % wcount,
              "Split into several sections of 150-350 words, one concept each.")

    # 6. Definitional form.
    is_definitional = bool(re.match(r"(?i)^(what|who)\s+(is|are)\b", heading)) or "definition" in hl
    subject = re.sub(r"(?i)^(what|who)\s+(is|are)\s+(a|an|the)?\s*", "", heading).strip(" ?:").strip()
    if is_definitional and subject:
        # The definition must be ABOUT the heading's subject -- a stray "there is a" elsewhere
        # in the paragraph is not a definition.
        pat = re.escape(subject).replace(r"\ ", r"\s+")
        has_copula = bool(re.search(
            r"(?i)\b%ss?\b[^.]{0,60}?\b(is|are)\s+(a|an|the|defined|used|known|called|the\s+practice)\b" % pat,
            body[:600]))
    else:
        has_copula = bool(re.search(r"\b(is|are)\s+(a|an|the)\s+\w+", body[:400], re.I)) or \
                     bool(re.search(r"\b(is|are)\s+(defined as|used to|the practice of)\b", body[:400], re.I))
    if is_definitional and not has_copula:
        scores["definition"] = 0.2
        issue("high", "definition", "Definitional section with no 'X is a Y that Z' sentence.",
              "Add an explicit definition — that copular shape is what models quote verbatim.")
    elif has_copula:
        scores["definition"] = 1.0
    else:
        scores["definition"] = 0.8

    # 7. Self-contained statistics.
    stat_sents = [s for s in ss if re.search(r"\d+(?:[.,]\d+)?\s*(?:%|percent|x\b|million|billion|hours?|minutes?|days?)", s)]
    stat_sents = [s for s in stat_sents if re.search(r"(?i)%s" % CLAIM_VERBS, s)]
    orphan = []
    for s in stat_sents:
        has_time = bool(re.search(r"\b(19|20)\d{2}\b|\b(?:monthly|annually|per year|per month|q[1-4])\b", s, re.I))
        has_src = bool(re.search(r"(?i)\b(according to|survey|study|report|benchmark|source|research|data from|measured|median|average of)\b", s))
        if not (has_time or has_src):
            orphan.append(s)
    if stat_sents and orphan:
        scores["stats"] = max(0.0, 1.0 - len(orphan) / len(stat_sents))
        issue("high", "stats", "%d statistic(s) with no timeframe or source: \"%s\""
              % (len(orphan), orphan[0][:90]),
              "Give each number: value + population + action + timeframe + source, in one sentence. "
              "Orphan numbers are dropped because they cannot be attributed.")
    else:
        scores["stats"] = 1.0

    # 8. Filler.
    found = [f for f in FILLER if f in blow]
    if found:
        scores["filler"] = max(0.0, 1.0 - 0.25 * len(found))
        issue("low", "filler", "Filler/marketing phrasing: %s" % ", ".join(found[:4]),
              "Cut it. Filler dilutes the passage embedding and carries no extractable claim.")
    else:
        scores["filler"] = 1.0

    total = sum(WEIGHTS[k] * scores.get(k, 1.0) for k in WEIGHTS)
    # A fatal defect caps the score regardless of what else passed -- otherwise an uncitable
    # chunk can score 75 on the strength of good size and no filler.
    crit = sum(1 for i in issues if i["severity"] == "critical")
    highs = sum(1 for i in issues if i["severity"] == "high")
    if crit:
        total = min(total, SEVERITY_CAPS["critical"])
    elif highs >= 2:
        total = min(total, SEVERITY_CAPS["high2"])
    elif highs == 1:
        total = min(total, SEVERITY_CAPS["high1"])
    order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    issues.sort(key=lambda i: order.get(i["severity"], 9))
    return {
        "heading": heading or "(no heading)", "level": chunk.get("level"),
        "words": wcount, "score": round(total, 1),
        "subscores": {k: round(v, 2) for k, v in scores.items()},
        "issues": issues,
    }


def load_source(target, is_url):
    if is_url:
        res = fetch(target)
        if res["status"] != 200:
            return None, "HTTP %s — %s" % (res["status"], res["error"] or "")
        p = parse_html(res["body"])
        return chunk_document(p), None
    with open(target, "r", errors="replace") as fh:
        text = fh.read()
    if target.lower().endswith((".html", ".htm")):
        return chunk_document(parse_html(text)), None
    return chunk_markdown(text), None


def main():
    ap = argparse.ArgumentParser(description="Lint content sections for AI-retrieval extractability")
    ap.add_argument("--url", help="URL to lint")
    ap.add_argument("--path", help="File or glob (markdown or HTML)")
    ap.add_argument("--entity", help="Product/brand name that each chunk should name")
    ap.add_argument("--category", help="Category phrase each chunk should name")
    ap.add_argument("--min-score", type=float, default=70.0, help="Fail threshold (default 70)")
    ap.add_argument("--json", help="Write JSON results here")
    ap.add_argument("--quiet", action="store_true", help="Only show chunks below --min-score")
    args = ap.parse_args()

    if not args.url and not args.path:
        ap.error("provide --url or --path")

    targets = []
    if args.url:
        targets.append((args.url, True))
    if args.path:
        matches = glob.glob(args.path, recursive=True) if any(c in args.path for c in "*?[") else [args.path]
        if not matches:
            print("No files matched %s" % args.path, file=sys.stderr)
            return 2
        targets.extend((m, False) for m in sorted(matches))

    all_results, failures, total_chunks = [], 0, 0
    for target, is_url in targets:
        chunks, err = load_source(target, is_url)
        if err:
            print("!! %s — %s" % (target, err), file=sys.stderr)
            continue
        chunks = [c for c in chunks if c.get("heading") or len(words(c.get("body", ""))) >= 25]
        results = [lint_chunk(c, args.entity, args.category) for c in chunks]
        all_results.append({"target": target, "chunks": results})
        total_chunks += len(results)

        avg = sum(r["score"] for r in results) / len(results) if results else 0.0
        print("\n\033[1m%s\033[0m — %d chunks, mean %.1f/100  %s" % (target, len(results), avg, bar(avg)))
        for r in results:
            below = r["score"] < args.min_score
            if below:
                failures += 1
            if args.quiet and not below:
                continue
            flag = "FAIL" if below else "ok  "
            print("  [%s] %5.1f  %s (%dw)" % (flag, r["score"], r["heading"][:64], r["words"]))
            for i in r["issues"]:
                if args.quiet and i["severity"] == "low":
                    continue
                print("         · %-8s %s" % (i["severity"], i["issue"]))
                if i.get("fix"):
                    print("           → %s" % i["fix"])

    if args.json:
        with open(args.json, "w") as fh:
            json.dump(all_results, fh, indent=2)
        print("\nWrote %s" % args.json, file=sys.stderr)

    print("\n%d/%d chunks below %.0f." % (failures, total_chunks, args.min_score))
    if not args.entity:
        print("Tip: pass --entity and --category to check chunk self-containment properly.")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
