#!/usr/bin/env python3
"""Build a stratified, fan-out-aware prompt set for measuring AI search visibility.

The prompt set is the experiment. Generate it once, FREEZE it, and reuse it for every
measurement round -- changing prompts between rounds invalidates the before/after comparison.

Usage:
  python3 promptset.py --init > aeo/config.json      # scaffold a config to fill in
  python3 promptset.py --config aeo/config.json --out aeo/promptset.json
  python3 promptset.py --config aeo/config.json --out aeo/promptset.json --format csv
"""

import argparse
import json
import re
import sys

TEMPLATE = {
    "product": "Acme Flags",
    "aliases": ["AcmeFlags", "Acme Flag"],
    "domains": ["acmeflags.com", "docs.acmeflags.com"],
    "homepage": "https://acmeflags.com",
    "category": "feature flag platform",
    "category_aliases": ["feature flags", "feature toggle tool"],
    "competitors": ["LaunchDarkly", "Unleash", "Flagsmith", "Split", "ConfigCat"],
    "icp": ["React teams", "self-hosted teams", "regulated healthcare companies", "startups under 50 engineers"],
    "jobs": ["roll out a feature gradually", "kill a bad release instantly", "run A/B tests"],
    "objections": ["security and compliance", "pricing at scale", "migration effort", "SDK language coverage"],
    "integrations": ["Datadog", "GitHub Actions", "Next.js", "Kubernetes"],
    "engines": ["chatgpt", "perplexity", "google_ai_mode", "claude", "gemini", "copilot"],
    "runs_per_prompt": 3,
    "proof": ["SOC 2 Type II", "Apache 2.0 licensed", "4KB React SDK"],
}

# (tier, template, needs) -- `needs` names the config list this template iterates over.
TIERS = [
    ("discovery", "best {category} tools", None),
    ("discovery", "what is the best {category}", None),
    ("discovery", "top {category} tools in {year}", None),
    ("discovery", "recommend a {category}", None),
    ("discovery", "open source {category} options", None),

    ("comparison", "{product} vs {competitor}", "competitors"),
    ("comparison", "{competitor} vs {product}: which is better", "competitors"),
    ("comparison", "compare {competitor} and {product} pricing", "competitors"),

    ("alternatives", "{competitor} alternatives", "competitors"),
    ("alternatives", "best alternatives to {competitor}", "competitors"),
    ("alternatives", "cheaper alternative to {competitor}", "competitors"),

    ("use_case", "best {category} for {icp}", "icp"),
    ("use_case", "which {category} should {icp} use", "icp"),
    ("use_case", "how do I {job}", "jobs"),
    ("use_case", "what tool lets me {job}", "jobs"),

    ("objection", "is {product} good for {objection}", "objections"),
    ("objection", "{category} {objection} comparison", "objections"),
    ("objection", "problems with {product}", None),
    ("objection", "is {product} worth it", None),

    ("integration", "{category} that works with {integration}", "integrations"),
    ("integration", "does {product} integrate with {integration}", "integrations"),
    ("integration", "how to use {product} with {integration}", "integrations"),

    ("pricing", "how much does {product} cost", None),
    ("pricing", "{product} pricing", None),
    ("pricing", "cheapest {category}", None),
    ("pricing", "is {product} free", None),

    ("migration", "migrating from {competitor} to {product}", "competitors"),
    ("migration", "how to switch from {competitor}", "competitors"),

    ("branded", "what is {product}", None),
    ("branded", "is {product} any good", None),
    ("branded", "who makes {product}", None),
    ("branded", "{product} reviews", None),
]

# Control prompts: same category space, no reason for the brand to move. Drift detector.
CONTROL = [
    "what is the history of {category} software",
    "explain how {category} tools work internally",
    "what are common mistakes when using {category} tools",
    "is {category} tooling worth the operational overhead",
    "what does the {category} market look like",
]


def slug(text):
    return re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")[:40]


def build(cfg, year, max_per_tier):
    prompts, seen = [], set()
    counters = {}

    def add(tier, text, meta):
        text = " ".join(text.split())
        key = text.lower()
        if key in seen:
            return
        if counters.get(tier, 0) >= max_per_tier:
            return
        seen.add(key)
        counters[tier] = counters.get(tier, 0) + 1
        prompts.append({
            "id": "%s_%03d" % (tier, counters[tier]),
            "tier": tier, "prompt": text, **meta,
        })

    base = {
        "product": cfg["product"],
        "category": cfg["category"],
        "year": str(year),
    }
    for tier, tmpl, needs in TIERS:
        if needs is None:
            try:
                add(tier, tmpl.format(**base), {})
            except KeyError:
                continue
            continue
        values = cfg.get(needs) or []
        singular = {"competitors": "competitor", "icp": "icp", "jobs": "job",
                    "objections": "objection", "integrations": "integration"}[needs]
        for v in values:
            try:
                add(tier, tmpl.format(**base, **{singular: v}), {singular: v})
            except KeyError:
                continue

    # Fan-out variants: qualifier-bearing sub-queries an engine generates internally.
    quals = list(cfg.get("icp") or [])[:4]
    for q in quals:
        add("use_case", "best {category} for {q} in {year}".format(q=q, **base), {"icp": q})
        add("use_case", "most affordable {category} for {q}".format(q=q, **base), {"icp": q})

    for i, tmpl in enumerate(CONTROL, 1):
        text = " ".join(tmpl.format(**base).split())
        if text.lower() not in seen:
            seen.add(text.lower())
            prompts.append({"id": "control_%03d" % i, "tier": "control", "prompt": text})

    return prompts


def main():
    ap = argparse.ArgumentParser(description="Generate a frozen AEO measurement prompt set")
    ap.add_argument("--init", action="store_true", help="Print a config template and exit")
    ap.add_argument("--config", help="Path to config JSON")
    ap.add_argument("--out", help="Write prompt set here (default stdout)")
    ap.add_argument("--format", choices=["json", "csv", "txt"], default="json")
    ap.add_argument("--year", type=int, default=2026)
    ap.add_argument("--max-per-tier", type=int, default=10,
                    help="Cap prompts per tier (default 10; keeps the set balanced)")
    args = ap.parse_args()

    if args.init:
        print(json.dumps(TEMPLATE, indent=2))
        return 0
    if not args.config:
        ap.error("provide --config (or --init to scaffold one)")

    with open(args.config) as fh:
        cfg = json.load(fh)
    for required in ("product", "category"):
        if not cfg.get(required):
            print("config missing required field: %s" % required, file=sys.stderr)
            return 2

    prompts = build(cfg, args.year, args.max_per_tier)
    tiers = {}
    for p in prompts:
        tiers[p["tier"]] = tiers.get(p["tier"], 0) + 1

    payload = {
        "version": 1,
        "product": cfg["product"],
        "category": cfg["category"],
        "competitors": cfg.get("competitors", []),
        "engines": cfg.get("engines", []),
        "runs_per_prompt": cfg.get("runs_per_prompt", 3),
        "generated_year": args.year,
        "tier_counts": tiers,
        "prompts": prompts,
    }

    if args.format == "json":
        text = json.dumps(payload, indent=2)
    elif args.format == "csv":
        rows = ["id,tier,prompt"]
        for p in prompts:
            rows.append('%s,%s,"%s"' % (p["id"], p["tier"], p["prompt"].replace('"', '""')))
        text = "\n".join(rows)
    else:
        text = "\n".join(p["prompt"] for p in prompts)

    if args.out:
        with open(args.out, "w") as fh:
            fh.write(text)
        print("Wrote %s — %d prompts across %d tiers:" % (args.out, len(prompts), len(tiers)),
              file=sys.stderr)
        for t, c in sorted(tiers.items()):
            print("  %-14s %d" % (t, c), file=sys.stderr)
        print("\nFREEZE this file. Reuse it unchanged for every measurement round.", file=sys.stderr)
        print("Run each prompt %d times per engine in a fresh, logged-out session."
              % payload["runs_per_prompt"], file=sys.stderr)
    else:
        print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
