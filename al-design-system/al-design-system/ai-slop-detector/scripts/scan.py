#!/usr/bin/env python3
"""
AI design-slop candidate locator.

This script does NOT decide what is slop. It finds *candidate* signals
(gradient classes, the AI-purple hex, glassmorphism, emoji-in-UI, copy
cliches, etc.) and reports where they live, tagged by category and a rough
weight. The skill's reasoning layer reads this output and renders the
verdict by weighing co-occurrence per file/section -- a lone gradient is
not slop; gradient + glassmorphism + Inter + "Supercharge your workflow"
+ ✨ is.

Usage:
    python scan.py [PATH ...]        # default: current directory
    python scan.py app/ components/  # specific dirs/files
    python scan.py --json            # machine-readable (default is JSON)

Output: JSON on stdout. Top-level keys:
    files:   { "<path>": { "score": int, "categories": [...],
                           "hits": [ {line, category, weight, signal, text} ] } }
    summary: { files_scanned, files_with_hits, category_totals }
"""
import json
import os
import re
import sys

# Directories we never want to walk into.
IGNORE_DIRS = {
    "node_modules", ".next", ".git", "dist", "build", "out", "coverage",
    ".turbo", ".vercel", ".cache", "vendor", "__pycache__", ".svelte-kit",
}
# File types worth scanning for UI slop.
EXTS = {".tsx", ".jsx", ".ts", ".js", ".mjs", ".cjs", ".css", ".scss",
        ".sass", ".less", ".vue", ".svelte", ".astro", ".html"}

# Weight tiers: how indicative a signal is ON ITS OWN.
HIGH, MED, LOW = 3, 2, 1

# Decorative emoji that show up in AI-generated headings/buttons/feature
# lists. Kept deliberately narrow to avoid flagging legitimate emoji use.
SLOP_EMOJI = "✨🚀🎉⚡🔥🌟💫🎯💎🪄🦾"

# Each signal: (category, weight, compiled regex). Regexes are intentionally
# permissive -- they LOCATE candidates; the model judges them in context.
def _rx(p):
    return re.compile(p, re.IGNORECASE)

SIGNALS = [
    # --- High-confidence tells ---------------------------------------
    ("ai_purple_hex", HIGH, _rx(r"#667eea|#764ba2")),
    ("gradient_text", HIGH, _rx(r"bg-clip-text|background-clip:\s*text|-webkit-background-clip:\s*text")),
    ("emoji_in_ui", HIGH, re.compile("[" + SLOP_EMOJI + "]")),

    # --- Medium: classic slop materials ------------------------------
    ("purple_gradient", MED, _rx(r"\b(from|via|to)-(purple|violet|indigo|fuchsia)-\d")),
    ("blue_purple_gradient", MED, _rx(r"\b(from|via|to)-(blue|sky|cyan)-\d00\b")),
    ("gradient_generic", MED, _rx(r"bg-(gradient|linear)-to-[trbl]|linear-gradient\(|radial-gradient\(")),
    ("glassmorphism", MED, _rx(r"backdrop-blur|backdrop-filter:\s*blur|bg-white/(5|10|20)\b|border-white/(10|20)\b")),
    ("neon_accent", MED, _rx(r"#38bdf8|#a855f7|#a78bfa|#8b5cf6|#7c3aed|text-(cyan|fuchsia|violet)-(300|400|500)|text-purple-(400|500)")),
    # "vibe purple": SOLID indigo/violet as the reflex accent -- the documented
    # origin of the AI-purple (Tailwind shipped indigo-500 #6366f1 as its
    # example accent). purple_gradient needs a from/via/to prefix, so a bare
    # `bg-indigo-500` CTA is otherwise uncaught. MED: a real brand can pick it.
    ("vibe_purple_accent", MED, _rx(r"#6366f1|\b(bg|text|border|ring)-(indigo|violet)-(400|500|600)\b")),
    ("inter_font", MED, _rx(r"font-family[^;]*\bInter\b|--font-inter|['\"]Inter['\"]|fontFamily[^,;]*Inter")),

    # --- Editorial-luxe / heritage-cosplay slop (the "anti-slop slop") ---
    # The second template models reach for once told to avoid SaaS slop:
    # the high-fashion / atelier look. These LOCATE the theatrical layer
    # (Didone + tracked mono labels + grain + ticker + fake heritage +
    # purple prose). The shared MATERIALS (bone palette, one warm accent,
    # serif/body pairing) are deliberately weighted LOW -- on their own
    # they're good taste, not slop. The verdict comes from convergence.
    ("editorial_serif", MED, _rx(
        r"Playfair[_ ]Display|Bodoni[_ ]Moda|Cormorant|GT[_ ]Sectra|"
        r"\bCanela\b|\bOgg\b|Reckless\s?Neue|Editorial[_ ]New|PP[_ ]Editorial|"
        r"Times[_ ]Now|\bDidone\b")),
    # font-mono AND a wide tracking value on the same line = the tracked-out
    # uppercase micro-label ("01 — COLLECTIONS"). Lookaheads require both.
    ("mono_microlabel", MED, _rx(r"(?=.*\bfont-mono\b)(?=.*tracking-\[0?\.[2-9])")),
    ("film_grain", MED, _rx(
        r"feturbulence|fractalnoise|baseFrequency|grain-field|"
        r"\bfilm[- ]?grain\b|\bhalftone\b|\bduotone\b")),
    ("marquee_ticker", MED, _rx(r"\bmarquee\b|\bticker\b|translateX\(-50%\)")),
    ("fake_heritage", LOW, _rx(
        r"\best\.?\s*\d{4}\b|\bsince\s+(18|19|20)\d{2}\b|established\s+\d{4}|"
        r"\bmaison\b|\batelier\b|haute\s*couture|\bcouture\b|made[\s-]to[\s-]measure|"
        r"on\s+appointment|\bbespoke\b|\bpurveyor")),
    ("editorial_cliche", LOW, _rx(
        r"quiet luxury|less is more|less,?\s*but better|\bstudy in\b|"
        r"an exercise in|the art of\b|timeless elegance|effortless elegance|"
        r"understated|crafted with (intention|care)|where .{1,30} meets|"
        r"objects? of desire|form follows function|cut from|earn its|"
        r"in conversation with")),
    ("editorial_palette", LOW, _rx(
        r"\b(bg|text|border|from|via|to|fill|stroke|decoration)-"
        r"(paper|bone|cream|ivory|linen|oat|oatmeal|sand|porcelain|alabaster|"
        r"greige|ink|charcoal|oxblood|vermilion|terra-?cotta|rust|clay|ochre|"
        r"sienna|brick|claret|burgundy)\b"
        r"|--(paper|bone|ink|oxblood|vermilion|clay|greige|hairline)\b")),
    ("oversized_display", LOW, _rx(
        r"text-\[clamp\([^\]]*vw|leading-\[0?\.[6-9]|tracking-\[-0?\.0[2-9]")),
    ("numbered_label", LOW, _rx(r"(^|>|\"|\s)0\d\s*(—|–|\/)\s|\b0\d\s*\/\s*0\d\b")),

    # --- The 2026 wave: vibe-coded SaaS / mixed-typeface defaults -----
    # What Opus 4.6+ reaches for once told to avoid BOTH the purple-SaaS
    # look AND the heavy editorial costume: a "tasteful" middle path that
    # is its own new template. A grotesque/it-font body with ONE serif
    # italic accent word in the hero, vibe-lavender accents, cards with a
    # colored top/left edge, and soft colored glows. The signature move is
    # the mixed-typeface accent word ("cut from *silence*") -- one word
    # flipped into a serif italic, often in the accent color.

    # serif-italic accent word: either (a) `italic` + a serif font face on
    # one line, or (b) the `not-italic` flip used to pop a single word back
    # out of an italicized run (you only write `not-italic` to do this).
    ("serif_italic_accent", MED, _rx(
        r"\bnot-italic\b"
        r"|(?=.*\bitalic\b)(?=.*(font-serif|font-display|Instrument[_ ]Serif|"
        r"Playfair|Cormorant|Bodoni|Canela|\bOgg\b|GT[_ ]Sectra))")),
    # the "new Inter": trendy default it-fonts reached for to look
    # un-default. Corroborator only -- any one can be a deliberate pick.
    # NOTE: premium paid faces cited as the *cure* for slop (Söhne, Untitled
    # Sans, GT America) are deliberately NOT here -- picking them is a choice,
    # not a default-grab. This list is the FREE/ubiquitous "new Inter" set.
    ("trendy_default_font", MED, _rx(
        r"Space[_ ]Grotesk|Instrument[_ ]Serif|\bGeist\b|Bricolage[_ ]Grotesque|"
        r"\bSyne\b|\bFraunces\b|"
        r"\bSatoshi\b|General[_ ]Sans|Cabinet[_ ]Grotesk|Clash[_ ]Display|"
        r"Schibsted[_ ]Grotesk|Hanken[_ ]Grotesk")),
    # the bento-box feature grid. LITERAL name only -- col-span/row-span grids
    # are everywhere and must not fire. LOW: a corroborator, not a verdict.
    ("bento_grid", LOW, _rx(r"\bbento\b")),
    # colored single-side card border ("as reliable as em-dashes"). Require
    # BOTH a thick side-border width AND a border-color on the same line --
    # a bare `border-t-2` is everyday UI (tabs, rules) and must not fire.
    ("accent_border_card", MED, _rx(
        r"(?=.*\bborder-(t|l|r|b)-(2|4|8)\b)"
        r"(?=.*\bborder-(purple|violet|indigo|blue|sky|cyan|fuchsia|pink|rose|"
        r"emerald|teal|amber|orange|red)-\d00\b)")),
    # soft colored glow: a colored Tailwind shadow, or an arbitrary 0-offset
    # blur shadow / colored drop-shadow used as a glow.
    ("colored_glow", MED, _rx(
        r"shadow-(purple|violet|indigo|blue|sky|cyan|fuchsia|pink|rose)-\d00(/\d+)?"
        r"|shadow-\[0_0_[0-9]|drop-shadow-\[[^\]]*(rgba?\(|#)")),

    # --- The dark dev-tool editorial variant -------------------------
    # The editorial costume ported to a DARK dev-tool / community
    # product: near-black canvas, ONE warm orange/terracotta accent, a
    # high-contrast serif display headline (caught by editorial_serif),
    # a serif-italic accent clause (serif_italic_accent), monospace for
    # all UI chrome, and a hero decorated with tilted/overlapping cards
    # full of fabricated community content. CRITICAL: the materials here
    # are exactly Linear/Vercel/Resend's real brand language -- weight
    # them LOW. The tell is the theatrical/fabricated layer (the tilted
    # fake-community collage), not the dark+mono+serif palette.

    # monospace as the UI/body typeface (not just a tracked micro-label).
    # Match specific families, NOT the bare `font-mono` utility -- that
    # fires on every <code> block and legit mono-brand site. LOW: a mono
    # brand face is good taste; it only matters inside the constellation.
    ("mono_ui_font", LOW, _rx(
        r"JetBrains[_ ]Mono|IBM[_ ]Plex[_ ]Mono|Space[_ ]Mono|Geist[_ ]Mono|"
        r"Fira[_ ]Code|Fira[_ ]Mono|Roboto[_ ]Mono|Martian[_ ]Mono|"
        r"Commit[_ ]Mono|DM[_ ]Mono|Azeret[_ ]Mono|Berkeley[_ ]Mono")),
    # tilted / scattered floating cards used as hero decoration
    # (`rotate-3`, `-rotate-2`, `rotate-[6deg]`). Small decorative tilts
    # only -- 45/90/180 are real transforms and animate-spin is motion,
    # so they're excluded. LOW: one tilt is fine; the SLOP is a STACK of
    # overlapping tilted cards (judge the cluster, read the file).
    ("tilted_card", LOW, _rx(
        r"\b-?rotate-(1|2|3|6|12)\b|rotate-\[-?\d+(\.\d+)?deg\]"
        r"|transform:\s*rotate\(|\srotate\(-?\d+(\.\d+)?deg\)")),

    # --- Low: only meaningful inside a constellation -----------------
    ("uniform_card", LOW, _rx(r"\brounded-2xl\b|\bshadow-(lg|xl|2xl)\b")),
    ("centered_screen", LOW, _rx(r"min-h-screen")),
    ("dark_slop_bg", LOW, _rx(
        r"#0f172a|bg-slate-900|bg-\[#0f172a\]|#000000\b|bg-black\b|"
        r"bg-(zinc|neutral|stone|gray|slate)-950|#0a0a0[a-f0-9]")),
    ("copy_cliche", LOW, _rx(
        r"supercharge|all[- ]in[- ]one|scale without limits|build the future|"
        r"seamless(ly)?|unlock your|best[- ]in[- ]class|cutting[- ]edge|"
        r"lorem ipsum|most popular|effortless(ly)?|elevate your|empower|"
        r"unleash|game[- ]chang|revolution(ize|ary)|next[- ]gen(eration)?|"
        r"take it to the next level|powered by ai|the future of")),
]

# centered_screen is only interesting when paired with centering utilities
# on the same line; tighten it to cut noise.
CENTERED_PAIR = _rx(r"items-center")


def iter_files(paths):
    for p in paths:
        if os.path.isfile(p):
            if os.path.splitext(p)[1] in EXTS:
                yield p
            continue
        for root, dirs, files in os.walk(p):
            dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]
            for f in files:
                if ".min." in f:
                    continue
                if os.path.splitext(f)[1] in EXTS:
                    yield os.path.join(root, f)


def scan_file(path):
    hits = []
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as fh:
            lines = fh.readlines()
    except OSError:
        return hits
    for i, raw in enumerate(lines, 1):
        line = raw.rstrip("\n")
        if len(line) > 2000:  # skip absurdly long (likely minified) lines
            continue
        for category, weight, rx in SIGNALS:
            if not rx.search(line):
                continue
            if category == "centered_screen" and not CENTERED_PAIR.search(line):
                continue
            snippet = line.strip()
            if len(snippet) > 200:
                snippet = snippet[:197] + "..."
            hits.append({
                "line": i,
                "category": category,
                "weight": weight,
                "signal": category,
                "text": snippet,
            })
    return hits


def main(argv):
    paths = [a for a in argv if not a.startswith("--")] or ["."]
    files = {}
    category_totals = {}
    scanned = 0
    for path in iter_files(paths):
        scanned += 1
        hits = scan_file(path)
        if not hits:
            continue
        cats = sorted({h["category"] for h in hits})
        score = sum(h["weight"] for h in hits)
        files[path] = {"score": score, "categories": cats, "hits": hits}
        for h in hits:
            category_totals[h["category"]] = category_totals.get(h["category"], 0) + 1

    out = {
        "files": files,
        "summary": {
            "files_scanned": scanned,
            "files_with_hits": len(files),
            "category_totals": category_totals,
        },
    }
    print(json.dumps(out, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1:])
