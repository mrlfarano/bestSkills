#!/usr/bin/env python3
"""Score captured answer-engine responses into AEO metrics, with before/after comparison.

Reads run files from <runs_dir>/<engine>/run_*.json (shape documented in
references/07-measurement.md), and reports presence, citation, recommendation, share of
voice, position, sentiment, and the competing-source list.

Deltas inside the run-to-run range are reported as NOISE, not as wins.

Usage:
  python3 score_runs.py --config aeo/config.json --promptset aeo/promptset.json \
      --runs aeo/runs --out aeo/baseline.json --label baseline

  python3 score_runs.py --config aeo/config.json --promptset aeo/promptset.json \
      --runs aeo/runs_after --out aeo/after.json --label after \
      --compare aeo/baseline.json --report aeo/report.md

  python3 score_runs.py --scaffold aeo/runs/chatgpt --promptset aeo/promptset.json --runs-count 3
"""

import argparse
import collections
import glob
import json
import os
import re
import statistics
import sys
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from aeolib import bar, pct, sentences  # noqa: E402

NEGATIVE = [
    "however", "but ", "lacks", "limited", "missing", "downside", "drawback",
    "concern", "criticism", "complaint", "expensive", "costly", "not ideal",
    "less mature", "fewer", "weakness", "caveat", "unfortunately", "struggles",
    "no longer", "outdated", "buggy", "unreliable", "steep learning curve",
]
POSITIVE = [
    "best", "recommended", "excellent", "strong", "leading", "popular",
    "reliable", "robust", "great", "ideal", "top choice", "well-suited",
    "mature", "comprehensive", "easy to", "powerful", "favorite", "standout",
]
# Phrasing that marks the actual recommendation, as opposed to a passing mention.
REC_MARKERS = [
    "recommend", "best choice", "best option", "go with", "should use", "top pick",
    "i'd suggest", "i would suggest", "consider using", "great choice", "best for",
    "the strongest", "your best bet", "most suitable", "ideal choice",
]


def brand_variants(cfg):
    names = [cfg["product"]] + list(cfg.get("aliases") or [])
    return [n for n in names if n.strip()]


def find_mentions(text, names):
    low = text.lower()
    hits = []
    for n in names:
        for m in re.finditer(r"\b" + re.escape(n.lower()) + r"\b", low):
            hits.append(m.start())
    return sorted(hits)


def mention_position(text, names, competitors):
    """Rank of first brand mention among all entity first-mentions. 1 = mentioned first."""
    firsts = []
    ours = find_mentions(text, names)
    if ours:
        firsts.append(("__brand__", ours[0]))
    for c in competitors:
        h = find_mentions(text, [c])
        if h:
            firsts.append((c, h[0]))
    if not ours:
        return None, len(firsts)
    firsts.sort(key=lambda x: x[1])
    for i, (who, _) in enumerate(firsts, 1):
        if who == "__brand__":
            return i, len(firsts)
    return None, len(firsts)


def sentiment_for(text, names):
    """Sentiment of the sentences that actually mention the brand."""
    rel = [s for s in sentences(text) if any(n.lower() in s.lower() for n in names)]
    if not rel:
        return "absent", 0
    blob = " ".join(rel).lower()
    pos = sum(1 for w in POSITIVE if w in blob)
    neg = sum(1 for w in NEGATIVE if w in blob)
    if pos > neg:
        return "positive", pos - neg
    if neg > pos:
        return "negative", pos - neg
    return "neutral", 0


def is_recommended(text, names):
    """Brand named in a sentence that carries recommendation phrasing."""
    for s in sentences(text):
        sl = s.lower()
        if any(n.lower() in sl for n in names) and any(m in sl for m in REC_MARKERS):
            return True
    # Or listed as an enumerated option (numbered/bulleted list line naming the brand).
    for line in text.splitlines():
        ll = line.strip().lower()
        if re.match(r"^(\d+[.)]|[-*•])\s", ll) and any(n.lower() in ll for n in names):
            return True
    return False


def domain_of(url):
    try:
        d = urllib.parse.urlparse(url).netloc.lower()
        return d[4:] if d.startswith("www.") else d
    except Exception:
        return ""


def score_run(run, cfg, promptset):
    names = brand_variants(cfg)
    competitors = cfg.get("competitors", [])
    own = set(d.lower().lstrip("www.") for d in (cfg.get("domains") or []))
    tiers = {p["id"]: p["tier"] for p in promptset["prompts"]}

    per_tier = collections.defaultdict(lambda: collections.Counter())
    comp_mentions = collections.Counter()
    cited_domains = collections.Counter()
    competing = collections.Counter()
    positions, sentiments, rows = [], collections.Counter(), []
    n = 0

    for r in run.get("responses", []):
        pid = r.get("prompt_id", "")
        tier = tiers.get(pid, "unknown")
        if tier == "control":
            pass  # scored, but reported separately
        text = r.get("answer") or ""
        cites = r.get("citations") or []
        n += 1

        present = bool(find_mentions(text, names))
        own_cited = any(domain_of(u) in own for u in cites)
        recommended = present and is_recommended(text, names)
        pos, total_entities = mention_position(text, names, competitors)
        sent, _ = sentiment_for(text, names)

        per_tier[tier]["n"] += 1
        per_tier[tier]["present"] += int(present)
        per_tier[tier]["cited"] += int(own_cited)
        per_tier[tier]["recommended"] += int(recommended)

        if present:
            comp_mentions["__brand__"] += 1
        for c in competitors:
            if find_mentions(text, [c]):
                comp_mentions[c] += 1
        for u in cites:
            d = domain_of(u)
            if not d:
                continue
            cited_domains[d] += 1
            if d not in own:
                competing[d] += 1
        if pos:
            positions.append(pos)
        sentiments[sent] += 1
        rows.append({"prompt_id": pid, "tier": tier, "present": present,
                     "own_cited": own_cited, "recommended": recommended,
                     "position": pos, "sentiment": sent})

    total_mentions = sum(comp_mentions.values())
    non_control = [r for r in rows if r["tier"] != "control"]
    nc = max(1, len(non_control))
    control = [r for r in rows if r["tier"] == "control"]

    return {
        "engine": run.get("engine"), "run": run.get("run"),
        "captured_at": run.get("captured_at"), "model_version": run.get("model_version"),
        "capture_method": run.get("capture_method"),
        "n_responses": n, "n_scored": len(non_control),
        "presence_rate": pct(sum(r["present"] for r in non_control), nc),
        "citation_rate": pct(sum(r["own_cited"] for r in non_control), nc),
        "recommendation_rate": pct(sum(r["recommended"] for r in non_control), nc),
        "share_of_voice": pct(comp_mentions.get("__brand__", 0), total_mentions),
        "mean_position": round(statistics.mean(positions), 2) if positions else None,
        "control_presence_rate": pct(sum(r["present"] for r in control), max(1, len(control))) if control else None,
        "sentiment": dict(sentiments),
        "competitor_mentions": {("%s" % k if k != "__brand__" else cfg["product"]): v
                                for k, v in comp_mentions.most_common()},
        "cited_domains": dict(cited_domains.most_common(30)),
        "competing_sources": dict(competing.most_common(30)),
        "per_tier": {t: {"n": c["n"],
                         "presence": pct(c["present"], c["n"]),
                         "citation": pct(c["cited"], c["n"]),
                         "recommendation": pct(c["recommended"], c["n"])}
                     for t, c in per_tier.items()},
        "rows": rows,
    }


def aggregate(scored):
    """Mean and range across runs. The range is what tells you if a delta is real."""
    if not scored:
        return {}
    metrics = ["presence_rate", "citation_rate", "recommendation_rate", "share_of_voice",
               "control_presence_rate"]
    out = {"runs": len(scored)}
    for m in metrics:
        vals = [s[m] for s in scored if s.get(m) is not None]
        if not vals:
            out[m] = None
            continue
        out[m] = {"mean": round(statistics.mean(vals), 1),
                  "min": round(min(vals), 1), "max": round(max(vals), 1),
                  "range": round(max(vals) - min(vals), 1)}
    poss = [s["mean_position"] for s in scored if s.get("mean_position")]
    out["mean_position"] = round(statistics.mean(poss), 2) if poss else None

    comp, cited, competing, sent = (collections.Counter() for _ in range(4))
    tier_acc = collections.defaultdict(lambda: collections.defaultdict(list))
    for s in scored:
        comp.update(s["competitor_mentions"])
        cited.update(s["cited_domains"])
        competing.update(s["competing_sources"])
        sent.update(s["sentiment"])
        for t, d in s["per_tier"].items():
            for k in ("presence", "citation", "recommendation"):
                tier_acc[t][k].append(d[k])
    out["competitor_mentions"] = dict(comp.most_common())
    out["cited_domains"] = dict(cited.most_common(25))
    out["competing_sources"] = dict(competing.most_common(25))
    out["sentiment"] = dict(sent)
    out["per_tier"] = {
        t: {k: round(statistics.mean(v), 1) for k, v in d.items()}
        for t, d in tier_acc.items()
    }
    out["model_versions"] = sorted({s.get("model_version") for s in scored if s.get("model_version")})
    out["capture_methods"] = sorted({s.get("capture_method") for s in scored if s.get("capture_method")})
    return out


def load_runs(runs_dir):
    by_engine = collections.defaultdict(list)
    for path in sorted(glob.glob(os.path.join(runs_dir, "*", "*.json"))):
        try:
            with open(path) as fh:
                data = json.load(fh)
        except Exception as e:
            print("!! skipping %s: %s" % (path, e), file=sys.stderr)
            continue
        engine = data.get("engine") or os.path.basename(os.path.dirname(path))
        data["engine"] = engine
        by_engine[engine].append(data)
    return by_engine


def scaffold(out_dir, promptset, engine, runs_count):
    os.makedirs(out_dir, exist_ok=True)
    written = []
    for i in range(1, runs_count + 1):
        path = os.path.join(out_dir, "run_%d.json" % i)
        if os.path.exists(path):
            print("exists, not overwriting: %s" % path, file=sys.stderr)
            continue
        payload = {
            "engine": engine, "run": i, "captured_at": "", "model_version": "",
            "capture_method": "manual",
            "responses": [{"prompt_id": p["id"], "prompt": p["prompt"], "answer": "", "citations": []}
                          for p in promptset["prompts"]],
        }
        with open(path, "w") as fh:
            json.dump(payload, fh, indent=2)
        written.append(path)
    for p in written:
        print("Wrote %s" % p, file=sys.stderr)
    print("\nFill in `answer` and `citations` for each prompt, then run score_runs.py.", file=sys.stderr)


def verdict(before, after, rng):
    if before is None or after is None:
        return "—"
    delta = after - before
    if abs(delta) <= max(rng, 2.0):
        return "noise (within run range ±%.0f)" % rng
    return "**significant** %s" % ("improvement" if delta > 0 else "regression")


def render_report(label, agg_by_engine, cfg, compare=None):
    L = ["# AEO measurement — %s (%s)\n" % (cfg["product"], label)]
    overall = {}
    for engine, agg in sorted(agg_by_engine.items()):
        L.append("## %s\n" % engine)
        L.append("Runs: %d · capture: %s · model versions: %s\n"
                 % (agg.get("runs", 0), ", ".join(agg.get("capture_methods") or ["?"]),
                    ", ".join(agg.get("model_versions") or ["unrecorded"])))
        prev = (compare or {}).get(engine, {}) if compare else {}
        L.append("| Metric | %s | %s | Delta | Verdict |" % ("Baseline" if compare else "—", label.title()))
        L.append("|---|---|---|---|---|")
        for key, name in [("presence_rate", "Presence rate"), ("citation_rate", "Citation rate"),
                          ("recommendation_rate", "Recommendation rate"),
                          ("share_of_voice", "Share of voice"),
                          ("control_presence_rate", "Control group (drift check)")]:
            cur = agg.get(key)
            if not cur:
                continue
            b = (prev.get(key) or {}).get("mean") if prev else None
            rng = max(cur.get("range", 0), (prev.get(key) or {}).get("range", 0) if prev else 0)
            delta = ("%+.1fpp" % (cur["mean"] - b)) if b is not None else "—"
            L.append("| %s | %s | %.1f%% ±%.0f (%.0f–%.0f) | %s | %s |" % (
                name, ("%.1f%%" % b) if b is not None else "—",
                cur["mean"], rng / 2.0, cur["min"], cur["max"], delta,
                verdict(b, cur["mean"], rng) if b is not None else "baseline"))
        if agg.get("mean_position"):
            L.append("| Mean position | — | %.2f | — | lower is better |" % agg["mean_position"])
        overall[engine] = agg.get("presence_rate", {}).get("mean", 0)

        # A control group that moved with the target invalidates the table above it.
        if prev:
            cb = (prev.get("control_presence_rate") or {}).get("mean")
            ca = (agg.get("control_presence_rate") or {}).get("mean")
            pb = (prev.get("presence_rate") or {}).get("mean")
            pa = (agg.get("presence_rate") or {}).get("mean")
            if None not in (cb, ca, pb, pa):
                cd, pd_ = ca - cb, pa - pb
                if abs(cd) >= 5 and (abs(pd_) < 2 or abs(cd) >= 0.5 * abs(pd_)):
                    L.append(
                        "\n> **Drift warning.** The control group moved %+.1fpp while the target prompts "
                        "moved %+.1fpp. Control prompts should not respond to your changes, so this is "
                        "evidence of engine-wide drift or a model update — not of your work. Treat the "
                        "deltas above as unproven and re-baseline before reporting them.\n" % (cd, pd_))

        if agg.get("per_tier"):
            L.append("\n### By intent tier\n")
            L.append("| Tier | Presence | Citation | Recommendation |")
            L.append("|---|---|---|---|")
            for t, d in sorted(agg["per_tier"].items(), key=lambda x: -x[1].get("presence", 0)):
                L.append("| %s | %.0f%% | %.0f%% | %.0f%% |"
                         % (t, d.get("presence", 0), d.get("citation", 0), d.get("recommendation", 0)))

        if agg.get("competitor_mentions"):
            L.append("\n### Share of voice\n")
            total = sum(agg["competitor_mentions"].values()) or 1
            for who, cnt in list(agg["competitor_mentions"].items())[:10]:
                marker = " ←" if who == cfg["product"] else ""
                L.append("- `%s` %-22s %5.1f%%%s" % (bar(100 * cnt / total, 16), who, 100 * cnt / total, marker))

        if agg.get("competing_sources"):
            L.append("\n### Competing sources — your off-site target list\n")
            L.append("Domains cited instead of yours. Work these in `references/05-offsite-consensus.md`.\n")
            for d, c in list(agg["competing_sources"].items())[:15]:
                L.append("- %s (%d citations)" % (d, c))

        if agg.get("sentiment"):
            L.append("\n### Sentiment: %s\n" % ", ".join("%s=%d" % kv for kv in agg["sentiment"].items()))
        L.append("")

    L.append("## Caveats\n")
    L.append("- Answer engines are non-deterministic. Deltas inside the run range are noise.")
    L.append("- Check the control group: if it moved as much as the target prompts, this is engine drift.")
    L.append("- A model version change between rounds invalidates the comparison. Re-baseline if so.")
    L.append("- Engines not listed above were **unmeasured**, not zero.")
    return "\n".join(L)


def main():
    ap = argparse.ArgumentParser(description="Score answer-engine runs into AEO metrics")
    ap.add_argument("--config", required=True)
    ap.add_argument("--promptset", required=True)
    ap.add_argument("--runs", help="Directory of <engine>/run_*.json files")
    ap.add_argument("--out", help="Write JSON results here")
    ap.add_argument("--report", help="Write Markdown report here")
    ap.add_argument("--label", default="current")
    ap.add_argument("--compare", help="Prior results JSON to diff against")
    ap.add_argument("--scaffold", help="Create empty run files in this directory")
    ap.add_argument("--engine", default="manual", help="Engine name for --scaffold")
    ap.add_argument("--runs-count", type=int, default=3)
    args = ap.parse_args()

    with open(args.config) as fh:
        cfg = json.load(fh)
    with open(args.promptset) as fh:
        promptset = json.load(fh)

    if args.scaffold:
        scaffold(args.scaffold, promptset, args.engine, args.runs_count)
        return 0
    if not args.runs:
        ap.error("provide --runs (or --scaffold to create empty run files)")

    by_engine = load_runs(args.runs)
    if not by_engine:
        print("No run files found under %s/<engine>/*.json" % args.runs, file=sys.stderr)
        print("Create them with --scaffold, or see references/07-measurement.md.", file=sys.stderr)
        return 2

    agg_by_engine, detail = {}, {}
    for engine, runs in by_engine.items():
        scored = [score_run(r, cfg, promptset) for r in runs]
        usable = [s for s in scored if s["n_scored"] > 0]
        if not usable:
            print("!! %s: run files contain no answers — fill them in first." % engine, file=sys.stderr)
            continue
        if len(usable) < 3:
            print("!! %s: only %d run(s). N>=3 required; treat results as indicative only."
                  % (engine, len(usable)), file=sys.stderr)
        agg_by_engine[engine] = aggregate(usable)
        detail[engine] = usable

    if not agg_by_engine:
        return 2

    compare = None
    if args.compare:
        with open(args.compare) as fh:
            compare = json.load(fh).get("aggregate")

    result = {"label": args.label, "product": cfg["product"],
              "aggregate": agg_by_engine, "runs": detail}
    if args.out:
        with open(args.out, "w") as fh:
            json.dump(result, fh, indent=2)
        print("Wrote %s" % args.out, file=sys.stderr)

    report = render_report(args.label, agg_by_engine, cfg, compare)
    if args.report:
        with open(args.report, "w") as fh:
            fh.write(report)
        print("Wrote %s" % args.report, file=sys.stderr)
    else:
        print(report)
    return 0


if __name__ == "__main__":
    sys.exit(main())
