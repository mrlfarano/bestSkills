---
name: ai-slop-detector
description: >-
  Audits a web UI codebase (React/Next/Vue/Svelte + Tailwind/CSS) for
  "AI design slop" — the generic, default-y patterns that make a UI look
  machine-generated: purple/indigo gradients, the #667eea→#764ba2 hero
  gradient, gradient-clipped text, glassmorphism, neon-on-dark accents,
  the Inter-everywhere default, card-on-everything with uniform radius and
  shadows, dead-centered single-column layouts, emoji in headings, and
  marketing-cliché copy ("Supercharge", "all-in-one", "Scale without
  limits"). Also catches the "anti-slop slop": the editorial / luxury /
  high-fashion template models flee to once told to avoid gradients —
  bone-paper backgrounds with one molten accent, defaulted Didone display
  serifs (Playfair/Bodoni), tracked-out monospace micro-labels, film grain,
  scrolling marquee tickers, fabricated heritage ("Est. 1931", "Maison",
  "Atelier"), oversized type that bleeds off the edge, and portentous
  purple-prose copy ("cut from silence", "a study in restraint"). Includes
  the editorial costume's dark dev-tool sibling: a near-black canvas, one warm
  orange/terracotta accent, a serif display with a colored serif-italic accent
  clause, monospace UI chrome everywhere, and a hero decorated with tilted,
  overlapping cards full of fabricated community content (invented usernames,
  initial-avatars, fake timestamps). And the
  newest "tasteful-middle" wave (Opus 4.6+): a clean grotesque body with one
  serif-italic accent word in the hero ("the platform that is *effortless*"),
  the new default it-fonts (Geist, Space Grotesk, Instrument Serif, Bricolage
  Grotesque), vibe-lavender accents, cards with a single colored top/left
  edge, soft colored CTA glows, a badge above the H1, and 1-2-3 step rows.
  Use this
  whenever the user wants to check whether a UI looks AI-generated, "samey",
  generic, too templated, too "tasteful", or full of "slop"; asks to
  find/flag/audit design clichés, gradients, glassmorphism, the
  editorial/fashion look, or template-y design; or wants a
  design-originality / "does this look AI-made" review — even if they don't
  use the exact word "slop". Reports findings with locations and fixes;
  does not modify code unless asked.
---

# AI Design-Slop Detector

This skill audits UI code for **AI design slop** — the cluster of default
choices that make an interface look generated rather than designed. It
produces a **report**: where the slop is, how confident the call is, and
what a deliberate alternative would be. It does **not** edit code unless the
user explicitly asks.

## The core idea: slop is a constellation, not a keyword

The most important judgment in this skill: **a single pattern is almost
never slop.** A gradient can be beautiful. Purple is a legitimate brand
color. A rounded card with a border is everyday UI. Inter is a fine
typeface.

What marks AI slop is **convergence** — many generic defaults co-occurring
with no evidence that a human made a deliberate choice. Flagging every
gradient or every `purple-500` in isolation produces noise that gets
ignored, and it punishes intentional design. So the rule is:

> Flag a **section or file** when **multiple** slop signals cluster together,
> or when a **high-confidence tell** appears (e.g. the `#667eea→#764ba2`
> gradient, gradient-clipped text, decorative emoji in headings). A lone
> low-confidence signal on an otherwise intentional page stays quiet.

When you're unsure whether something is deliberate or default, say so and
lower the confidence — don't force a verdict.

**There are three templates, not one.** The first is the purple-gradient SaaS
look. The second is the **editorial / luxury** look that models flee to once
told to avoid the first: bone paper, one molten accent, a Didone serif,
tracked-out mono labels, film grain, a marquee, fake heritage, purple-prose
copy. It reads as *tasteful*, so it slips past gradient-tuned instincts — but
it's the same convergence in a better suit. Judge it the same way. The
critical trap: its **materials** (a warm palette, a serif/body pairing, one
accent) are exactly what *good* restrained design also uses. Never flag a
bone-colored serif site on palette alone — require multiple **theatrical**
signals (grain + marquee + fake heritage + mono micro-labels + oversized
Didone + purple prose), and weight the copy heavily: editorial slop is
visual costume dressing copy that says nothing specific about the product.

The editorial template has a **dark dev-tool sibling**, reached for by AI
startups and "communities for builders": a near-black canvas, one warm
orange/terracotta accent, the same high-contrast serif display with a colored
serif-italic accent *clause*, **monospace for all UI chrome** (nav, badges,
timestamps, tags), and a hero decorated with a **stack of tilted, overlapping
cards** holding **fabricated community content** (invented usernames,
initial-avatars, fake timestamps, fake posts). Same trap, dark mode: those
materials — near-black + mono + a warm accent + a serif headline — are exactly
the brand language of Linear, Vercel, and Resend, so **never flag this stack
on materials alone.** The tell is the **fabricated decorative layer** (the
fake-community collage) plus the serif-italic clause over copy it doesn't
earn. And don't reuse the editorial "empty copy" anchor by reflex here:
dev-tool copy is often fairly concrete — if the words say something specific,
the anchor is the *faked decoration*, not the prose.

The third is the **"tasteful-middle" wave** (Opus 4.6+), reached for once a
model is told to avoid *both* of the above: a clean grotesque body with **one
serif-italic accent word** in the hero ("the platform that is *effortless*"),
the new default it-fonts (Geist / Space Grotesk / Instrument Serif /
Bricolage Grotesque — the new Inter), **vibe-lavender** accents instead of a
full gradient, cards with a single colored top/left edge, a soft colored glow
on the CTA, a badge above the H1, and a 1-2-3 step row. It is deliberately
restrained, so it evades both the `#667eea` instinct and the Bodoni-and-grain
instinct — but it's the same machine convergence. The same trap applies: the
serif-italic move, a single it-font, and one lavender accent are each fine in
isolation (good design mixes type and picks Geist on purpose). Flag the
**cluster**, with the empty copy as the anchor — never a lone it-font or a
single italic word.

## Workflow

### 1. Locate candidate signals

Run the scanner from the skill directory against the UI source. It walks the
codebase (skipping `node_modules`, `.next`, build output, etc.), and emits
JSON: per file, a `score`, the distinct `categories` present, and every
`hit` with line number and snippet. It **locates** candidates — it does not
decide what's slop. That's your job in step 3.

```bash
python3 <skill-dir>/scripts/scan.py <paths...>   # default: current dir
```

Scan the **whole UI codebase** by default (the user asked for a full audit).
If they point you at specific files or a diff, scan those instead.

### 2. Read the catalogue

Read `references/patterns.md`. It explains each signal category, **why** it
reads as AI-generated, and what a deliberate alternative looks like. The
category names there match the scanner's `category` field, so you can map
hits to explanations directly. Your fix suggestions should draw on the
"Better:" guidance there rather than inventing generic advice.

### 3. Render verdicts by constellation

Go file by file (and within a file, section by section). For each, look at
*which* categories co-occur and read the actual code around the hits — the
scanner gives you candidates, but you decide. Weigh it:

- **High** — a high-confidence tell (`ai_purple_hex`, `gradient_text`,
  `emoji_in_ui`), OR three or more distinct categories clustering in one
  component. For the SaaS template that's e.g. gradient + glassmorphism +
  neon accent + cliché copy; for the **editorial template** it's the
  theatrical stack — Didone serif + tracked mono labels + film grain +
  marquee + fake heritage + purple-prose copy. For the **tasteful-middle
  template** it's serif-italic accent word + a trendy it-font + vibe-lavender
  + colored-edge cards + colored CTA glow + badge-above-H1, over empty copy.
  This section reads as machine-generated. (Neither the editorial nor the
  tasteful-middle template has a single slam-dunk hex like `#667eea` — the
  high verdict comes from the cluster, with the empty copy as anchor.)
- **Medium** — two categories co-occurring, or one medium signal applied
  pervasively (Inter as the global default with no pairing; a defaulted
  Didone everywhere; `rounded-2xl` + `shadow-lg` on every card). Generic,
  worth reconsidering.
- **Low** — a single low-confidence signal, or a pattern that may well be
  intentional. Mention it, but frame it as "possibly deliberate — confirm."
  **A bone palette, a serif/body pairing, or one warm accent on its own is
  Low at most** — those are also the materials of good restrained design, so
  never let `editorial_palette` alone carry a verdict.

Also weigh things the scanner can't see well: **card nesting**, **uniform
spacing/radius across the whole UI**, **predictable section order**
(hero → 3-up feature grid → testimonials → pricing → CTA), and **copy that
says nothing specific**. The copy test is decisive for the editorial
template: read the actual words. If the page is all mood and metaphor ("cut
from silence," "an argument made in cloth") with no real collection names,
products, prices, or facts underneath, the visual costume is dressing
emptiness — that's the slop, regardless of how tasteful the type looks.
A genuine atelier site has actual content; the slop is atmosphere only.
Read the files to judge these.

Don't flag the same root issue ten times. If one component is slop-laden,
report it once with the cluster of evidence, not one finding per class.

### 4. Write the report

Use this structure:

```
# AI Design-Slop Audit

**Verdict:** <one line — e.g. "Two components read as AI-generated; the rest is clean.">
Scanned <N> files · <M> findings (<h> high, <m> medium, <l> low)

## Findings

### 🔴 High — <short title>
**Where:** `path/to/File.tsx:42–58`
**Signals:** gradient_text + ai_purple_hex + emoji_in_ui
**What's happening:** <plain description of the cluster, quoting the actual code>
**Why it reads as AI slop:** <the "why", grounded in the catalogue>
**Suggested fix:** <concrete, specific to this code — what to change to>

### 🟡 Medium — <short title>
...

### ⚪ Low / possibly intentional — <short title>
...

## Clean
<Note what scanned clean, so the report shows coverage, not just complaints.>
```

Rules for a useful report:
- **Order by severity**, highest first. Lead with the verdict so the user
  gets the headline immediately.
- **Quote the actual code** at each finding — it makes the call verifiable.
- **Make fixes specific** to the code in front of you, not boilerplate.
- **Show the clean parts.** A report that only lists complaints reads as a
  false-positive machine. Naming what's fine builds trust and proves the
  detector isn't just pattern-spamming.
- **If the codebase is clean, say so plainly** — "No significant slop
  detected." Don't manufacture findings to look thorough. A clean verdict on
  clean code is the skill working correctly.

## Evolving the skill

**Whenever the user points out something that looks like AI slop — a pattern,
hex, font, layout move, or copy cliché — that this skill doesn't already
catch, evolve the skill to match it.** The user's eye is the ground truth;
treat every such call-out as a gap to close, not a one-off comment. Update
`references/patterns.md` with the new signal (what it is, *why* it reads as
AI-generated, and the "Better:" alternative), add a detection rule to
`scripts/scan.py` so the scanner locates it, extend the `description` and the
relevant template/constellation notes above if it's a genuinely new family,
and add an example to `evals/evals.json`. Keep the constellation philosophy
intact — a new signal joins the cluster logic, it doesn't become a lone
auto-flag. Confirm with the user what changed so the skill keeps tracking
their taste over time.

## Scope

- **Report only.** Describe and suggest; don't modify files unless the user
  explicitly asks you to fix. If they do, fix the high-confidence findings
  first and show the diffs.
- This is about **design slop**, not general code quality, accessibility, or
  performance — stay in lane unless asked to widen it.
