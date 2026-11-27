# AI Design-Slop Pattern Catalogue

This is the reference the detector reasons against. Each entry explains the
signal, **why** it reads as AI-generated, and what a deliberate alternative
looks like. The scanner (`scripts/scan.py`) tags candidates with these
category names, so the names here match the `category` field in its output.

The throughline: **none of these are inherently bad.** A gradient can be
gorgeous; purple is a fine brand color; a rounded card with a border is
everyday UI. What marks slop is *convergence* — many of these defaults
showing up together, with no evidence of a human making a choice. Read the
signals as a constellation, not a checklist.

---

## Color & gradients

### `ai_purple_hex` — the canonical AI purple *(high confidence)*
The exact pair `#667eea → #764ba2` (a 135° linear gradient) is the single
most reliable tell. It's the default hero gradient memorized from a decade
of Bootstrap/Tailwind tutorials. Seeing either hex is near-conclusive on its
own.
- **Why slop:** it's nobody's brand color — it's the *median* of all
  training data.
- **Better:** derive a gradient from the product's actual palette, or drop
  the gradient for a solid that matches the brand.

### `vibe_purple_accent` — solid indigo/violet as the reflex accent *(medium)*
`#6366F1` / `indigo-500` (and its neighbors `violet-500 #8B5CF6`,
`purple-500 #A855F7`) used as a **solid** accent on CTAs, links, and borders —
`bg-indigo-500` as the default "primary." `indigo-500` is Tailwind's headline
example color, so it became the reflex button color; called out in the wild as
**"vibe purple."** A gradient prefix (`from-`/`via-`/`to-`) makes it read as
`purple_gradient`; a bare `bg-indigo-500` button is the same tell without the
sweep.
- **Why slop:** picked because it's the default, not because it's the brand.
- **Better:** use the product's actual accent color; if you have none yet, a
  neutral primary beats the reflex indigo. Weigh as one medium signal, not a
  slam-dunk — a real brand can legitimately choose indigo.

### `purple_gradient` / `blue_purple_gradient` / `gradient_generic` *(medium)*
`from-purple-* to-blue-*`, `from-indigo-* via-purple-* to-pink-*`,
`bg-gradient-to-br`, and the Tailwind v4 form `bg-linear-to-br`. The
purple→blue and indigo→fuchsia families dominate AI output.
- **Why slop:** gradients used as decoration with no semantic job, on every
  hero and CTA.
- **Better:** reserve gradients for where they carry meaning; prefer solids
  or very subtle tonal shifts; pull hues from the brand, not the defaults.

### `gradient_text` — clipped gradient on headings/metrics *(high confidence)*
`bg-clip-text text-transparent` over a gradient (or the raw
`-webkit-background-clip: text`). Especially on big hero headings and
dashboard "hero metrics."
- **Why slop:** a 2021 trend that became the default "make it pop" move.
- **Better:** solid high-contrast text; let weight/size/spacing create
  emphasis.

### `neon_accent` — neon-on-dark *(medium)*
Cyan `#38BDF8` / `text-cyan-400`, purple `#A855F7` / `text-purple-400`,
fuchsia/violet accents glowing on a near-black background.
- **Why slop:** the "AI SaaS dark theme" look — same three accents every
  time.
- **Better:** an intentional accent tied to the brand, with contrast checked
  for accessibility.

### `dark_slop_bg` — the default dark canvas *(low)*
`#0F172A` / `bg-slate-900`, plus **near-black** (`#000`, `#0a0a0a`,
`bg-black`, `bg-zinc-950` / `bg-neutral-950`) as the page background. Low
signal alone (lots of real apps are dark, and a near-black canvas is the
default of every good dev-tool brand), but meaningful alongside neon accents
and glassmorphism, or — in the **dark dev-tool editorial variant** below —
alongside a mono UI font, a warm accent, and a tilted fake-community collage.

---

## Typography

### `inter_font` — Inter / Roboto / Open Sans as the unthinking default *(medium)*
Inter set globally with no display/body distinction — "the Comic Sans of
AI." Roboto, Open Sans, and bare `system-ui` with zero customization read
the same way.
- **Why slop:** the most common fonts in training data, chosen by default
  rather than for the brand.
- **Better:** a deliberate pairing — a characterful display face for
  headings, a readable face for body. Even keeping Inter is fine *if* it's a
  choice, paired and tuned (tracking, weights) rather than a fallback.

---

## Cards & containers

### `uniform_card` — the card-on-everything reflex *(low, but central to constellations)*
Every block wrapped in `border border-gray-200 rounded-2xl shadow-lg`
(or `shadow-xl`), with identical radius and padding throughout.
- **Why slop:** the model reaches for a card whenever it's unsure how to
  group content, producing uniform boxes with no hierarchy. Watch for
  **card nesting** (cards inside cards inside cards) — a strong tell.
- **Better:** vary elevation/borders by importance; use whitespace and
  typography for grouping instead of drawing a box around everything; let
  some content sit directly on the page.
- **Over-rounding tell:** `rounded-3xl` and up (24px+) on small cards,
  inputs, and buttons — iOS-squircle radii applied to everything until it all
  reads as one soft blob. Paired with **shadows at a flat `0.1` opacity on
  every surface** (the default `shadow-sm`/`shadow` look), it's the signature
  "soft, friendly, generated" texture. Radius and elevation should vary with
  importance, not sit at one comfortable default everywhere.

### `glassmorphism` — frosted glass everywhere *(medium)*
`backdrop-blur` + `bg-white/10` + `border-white/20` — translucent cards
floating over a gradient or photo.
- **Why slop:** blur applied because it looks "modern," not because depth is
  needed; usually hurts legibility.
- **Better:** use blur sparingly for genuine layering (a sticky nav over
  content); otherwise solid surfaces.

---

## Layout & spacing

### `centered_screen` — everything dead-center *(low)*
`min-h-screen flex items-center justify-center` as the default page shell, so
every page is one centered column.
- **Why slop:** the safe layout when no real layout was designed.
- **Better:** a layout that fits the content — asymmetry, real grids, content
  that starts at the top and flows.

### Uniform spacing & sizing *(judgment, not a regex)*
One radius (`rounded-2xl`) on everything, one padding (`p-6`) on every
component, equal-height cards in a row regardless of content.
- **Why slop:** absence of a spacing *system* with intentional rhythm.
- **Better:** a scale with deliberate steps; spacing that reflects
  relationships between elements.

### Predictable information architecture *(judgment)*
The same section order on every landing page: hero → 3-up feature grid →
testimonials → pricing → big CTA → footer. The **three-column
icon→heading→description** feature grid is the signature unit.
- **Why slop:** the median SaaS template, assembled without thinking about
  *this* product's story.
- **Better:** sequence sections around what this specific audience needs to
  understand and in what order.

### `bento_grid` — the bento-box feature grid *(low, corroborator)*
The Apple-keynote-style **bento grid**: a mosaic of unequal rounded tiles
(some spanning two columns/rows) used to show off features. Detected only by
the literal `bento` name in classes/components — the `col-span`/`row-span`
grids that build one are everywhere and must not fire. It surged into AI
output as the default "feature showcase" once the plain three-up grid felt
tired.
- **Why slop:** the current reflex layout for "show many features at once,"
  reached for regardless of whether the content is actually a mosaic. A bento
  full of same-weight tiles is a 3-up grid wearing a costume.
- **Better:** a bento earns its keep when tile *size* maps to real
  importance (one hero capability large, supporting ones small). If every
  tile is equal, use a plain list or grid and stop performing hierarchy.

### FAQ accordion as filler *(judgment — read the questions)*
A "Frequently Asked Questions" block of 3+ collapsible Q&As at the bottom of
a landing page — a recurring tell on generated landing pages.
- **Why slop:** often generated to fill vertical space with questions no one
  asked, in the same collapsible pattern on every page. A real FAQ answers
  real objections; the slop version invents them.
- **Better:** keep it only if the questions are ones real prospects ask, in
  plain answers — otherwise cut it.

---

## Icons & decoration

### `emoji_in_ui` — decorative emoji in headings/buttons *(high confidence)*
✨🚀🔥🎉⚡ in headings, buttons, or feature bullets ("✨ Smart features").
- **Why slop:** filler enthusiasm; reads as a chatbot wrote the UI.
- **Better:** drop them, or use a real, consistent icon set with semantic
  meaning.

### Icon-on-every-label & decorative blobs *(judgment)*
A Lucide/Heroicon glued to every menu item and heading; large blurred
gradient "blobs" scattered in the background for vibes. The signature
feature-card unit is a **rounded-square icon container above a heading**
(often the icon tile larger than the text it introduces) — the universal AI
feature-card template. Lucide is the near-universal default icon set.
- **Better:** icons only where they aid scanning; backgrounds that support
  the content rather than decorate for its own sake.

### Generated imagery — stock-office photos & 3D blobs *(judgment — read the assets)*
Two recurring image tells, not detectable in the class soup (they live in
`<img>` src, asset filenames, or generated URLs — you have to look):
- The **"diverse team in an impossibly well-lit office looking at a laptop"**
  stock hero — the visual equivalent of "Supercharge your workflow."
- **Abstract 3D-render blobs floating in space** — glossy, "slightly too
  smooth, slightly too symmetrical" shapes used as hero art or spot
  illustration. The current default for "we need a graphic here."
- **Why slop:** decoration chosen because *something* had to fill the frame,
  with no tie to the actual product.
- **Better:** show the real product, a real screenshot, or real people;
  commission or draw art that says something specific. If there's nothing to
  show, whitespace beats a rendered blob.

---

## Editorial-luxe slop (the "anti-slop slop")

Once a model is told to avoid the purple-gradient SaaS look, it doesn't
invent something new — it flees to the **other** template it has memorized:
the high-fashion / atelier / heritage-house aesthetic. Bone-colored paper,
near-black ink, one molten red accent, a Didone display serif, tracked-out
monospace micro-labels, film grain, a scrolling ticker, a fabricated "Est.
1931," and terse, portentous copy. It looks *expensive*, which is exactly
why it slips past slop detectors tuned for gradients.

But it's the **same failure** wearing a better suit: cross-project
convergence on a single look, with no real product underneath. When ten
unrelated sites all reach for paper/ink/vermilion + Bodoni + a marquee +
"a study in restraint," that sameness is the tell, just as `#667eea` was.

> **The materials are not the slop.** A bone canvas, a serif/body pairing,
> and one warm accent are *good editorial taste* — restrained product UIs
> use exactly these (see `editorial_palette`, weighted LOW for this reason).
> What marks slop is the **theatrical layer**: when the costume —
> Didone + tracked mono labels + grain + ticker + fake heritage + oversized
> bleeding display + purple-prose copy — stacks up on a site that has no
> actual content to dress. Require **multiple theatrical signals** before
> calling it; never flag a bone-colored serif site on palette alone.

### `editorial_serif` — the Didone-as-default *(medium)*
`Playfair Display` (the runaway #1), `Bodoni Moda`, `Cormorant`, `GT Sectra`,
`Canela`, `Ogg`, `Reckless`, `Editorial New`. The high-contrast fashion serif
is the **Inter of the editorial look** — reached for to signal "luxury"
the way Inter is reached for to signal "clean." (next/font uses the
underscore form: `Bodoni_Moda`, `Playfair_Display`.)
- **Why slop:** chosen as a costume for "tasteful," not for the brand. The
  same three or four faces recur across every AI editorial site.
- **Better:** a display face actually matched to the house's voice; or earn
  the drama through scale, spacing, and a genuinely distinctive cut — not a
  defaulted Didone.

### `mono_microlabel` — tracked-out uppercase mono labels *(medium)*
A monospace face set in `UPPERCASE` with very wide tracking
(`tracking-[0.34em]`) for nav, eyebrows, and indices — "01 — COLLECTIONS,"
"VOLUME I / THE HOUSE."
- **Why slop:** the signature "art-directed" micro-label, pasted onto every
  section regardless of whether it organizes anything.
- **Better:** labels that aid navigation, in the brand's own type; reserve
  the tracked-mono move for where it genuinely classifies content.

### `film_grain` — texture-for-vibes overlay *(medium)*
`feTurbulence` / `fractalNoise` grain, `halftone` dot grids, `duotone`
color fields standing in for photography.
- **Why slop:** atmosphere with no function — "analog" texture sprayed over
  a digital page to manufacture soul.
- **Better:** if you need texture, let real imagery or material carry it;
  don't simulate film grain as a personality substitute.

### `marquee_ticker` — the scrolling ticker *(medium)*
A CSS `marquee` / `translateX(-50%)` loop of terse phrases ("MADE TO
MEASURE / ON APPOINTMENT / SINCE 1931").
- **Why slop:** decorative motion that says nothing and can't be read at
  speed; the default "make it feel alive" flourish.
- **Better:** drop it, or use motion to reveal information the user needs.

### `fake_heritage` — fabricated provenance *(low, telling in aggregate)*
"Est. 1931," "Since 19xx," "Maison," "Atelier," "Haute couture," "Made to
measure," "On appointment," "Bespoke," "Purveyors of."
- **Why slop:** invented lineage for a brand with no history — luxury
  cosplay. A real heritage house states facts; the slop performs age.
- **Better:** say what's actually true about who made this and why.

### `editorial_cliche` — purple-prose copy *(low, telling in aggregate)*
The editorial register's "Supercharge your workflow": "cut from silence,"
"an argument made in cloth," "a study in restraint," "we unmake everything
that does not earn its seam," "quiet luxury," "the art of," "where X meets
Y," "less, but better."
- **Why slop:** mood with no information — grammatically lovely fragments
  that perform depth while telling you nothing about the actual product.
  This is the strongest tell of the lot: the visual costume exists to dress
  copy that has nothing to say.
- **Better:** concrete specifics — what it is, who made it, what's in the
  collection — in a real voice.

### `editorial_palette` — bone + ink + one molten accent *(low — often intentional)*
Hand-named warm-neutral palettes (`bone`, `paper`, `ivory`, `oat`, `greige`,
`ink`, `charcoal`) with a single earthy accent (`oxblood`, `vermilion`,
`terracotta`, `clay`, `rust`, `claret`).
- **Why it's here:** it corroborates an editorial constellation. **On its
  own it is not slop** — a restrained product UI with `bg-bone text-ink` and
  one `clay` button is deliberate, good design. Weight it LOW and never let
  it carry a verdict alone.
- **Better:** nothing to fix if the palette is doing honest work; only
  reconsider when it's part of the full theatrical stack.

### `oversized_display` & `numbered_label` *(low)*
Display headlines sized in viewport units that bleed off the edge
(`text-[clamp(3rem,15vw,13rem)]`), near-zero line-height, negative tracking;
and zero-padded section indices ("00 — Manifesto," "01 / 03").
- **Why slop:** the defaulted "make it editorial" gestures — type as
  spectacle, numbering as decoration.
- **Better:** scale for legibility and hierarchy; number things only when
  the count means something.

### The dark dev-tool variant — the editorial costume in the dark

The editorial look has a **dark sibling**, reached for when the product is a
dev tool, an AI startup, or a "community for builders" rather than a fashion
house. Instead of bone paper it uses a **near-black canvas**; instead of one
vermilion it uses **one warm orange / terracotta** "molten" accent; it keeps
the **high-contrast serif display** (`editorial_serif`) and escalates the
serif-italic accent (`serif_italic_accent`) to a whole **colored italic
clause** ("The videos show you what to build. *This is where you build it.*");
and it sets **all the UI chrome in monospace** — nav, badges, the "NEW" pill,
timestamps, tags ("2h · general", "#general"). The hero is decorated with a
**stack of tilted, overlapping cards** showing **fabricated community
content** — invented usernames, initial-avatars, fake timestamps, fake chat
posts.

> **The materials are the real thing — that's the trap, again.** A near-black
> canvas + a monospace face + one warm accent + a serif headline is *exactly*
> the brand language of Linear, Vercel, Resend, and most genuinely
> well-designed dev tools today. This is the dark-mode twin of the
> `editorial_palette` warning: **never flag this stack on materials alone.**
> The tell is the **fabricated decorative layer** — the tilted collage of
> fake community posts, fake users, and fake timestamps used as hero set
> dressing — plus the serif-italic clause stretched over copy that doesn't
> earn it. Require those theatrical signals; the dark+mono+serif palette is
> LOW and corroborates, it never carries the verdict.
>
> **Don't reuse the editorial "empty copy" anchor reflexively here.** Fashion
> slop pairs the costume with pure mood ("cut from silence"). Dev-tool pages
> in this style often have *fairly concrete* copy ("a private community of
> builders shipping products with AI, with weekly implementation guides").
> If the words are specific, say so — the anchor here is the **fabricated
> decoration**, not the prose. Asserting empty copy when it isn't is
> manufacturing a finding.

### `mono_ui_font` — monospace as the whole UI typeface *(low, corroborator)*
A monospace family — `JetBrains Mono`, `IBM Plex Mono`, `Space Mono`,
`Geist Mono`, `Fira Code`, `Berkeley Mono` — set for nav, labels, body
micro-copy, and badges, not just for code. Detected by family name, **not**
the bare `font-mono` utility (which fires on every `<code>` block).
- **Why slop:** the reflex "make it look technical / like a terminal." A mono
  brand face is a legitimate, common dev-tool choice — so this is a
  constellation corroborator, never a standalone verdict.
- **Better:** mono is great for code, data, and genuine terminal UI; for
  prose and nav use a face chosen for reading. If mono *is* the brand voice,
  make it a tuned, deliberate choice, not a default-grab.

### `tilted_card` — the scattered tilted-card collage *(low, central to the constellation)*
Cards rotated a few degrees (`rotate-3`, `-rotate-2`, `rotate-[6deg]`) and
overlapped into a floating stack as hero decoration — most damning when the
cards hold **fabricated content** (see below).
- **Why slop:** the default "make the hero feel alive / show the product"
  move — faux screenshots tilted and stacked for vibes. A single tilted card
  is a fine flourish; a *scattered collage* of them is the tell.
- **Better:** show one real screenshot, legible and square-on; or earn the
  motion with content the user actually needs to see.

### Fabricated social proof / fake content *(judgment — read the page)*
The strongest tell in this variant and the hardest to regex: a hero (or
"wall") of **invented community** — usernames like "Hangry Samosa" / "Araujo",
colored **initial-avatars** ("HS", "LA", "LP"), fake **timestamps** ("2h ·
general"), fake channel tags ("#general"), and fake chat posts. It's the
dev-tool cousin of `fake_heritage` and the fake-testimonials under
`copy_cliche`: provenance the brand performs instead of having.
- **Why slop:** decorative fiction standing in for a product or a real
  community — activity theatre. A real community screenshot shows real people;
  the slop invents a cast.
- **Better:** show real posts (with permission), real numbers, or nothing —
  don't manufacture a populated app to imply traction that isn't there.

---

## The 2026 wave — the "tasteful middle" defaults

There is now a **third** template, distinct from both the purple-gradient
SaaS look and the heavy editorial costume. Once a model is told to avoid
*both*, Opus 4.6+ converges on a tasteful-middle landing page: a clean
grotesque body, **one** serif-italic accent word in the hero, vibe-lavender
accents instead of a full gradient, cards with a single colored edge, and a
soft colored glow on the primary button. It looks restrained and modern —
which is exactly why it slips past detectors tuned for `#667eea` or for the
Bodoni-and-grain editorial stack. Judge it by the same rule: a cluster of
these defaults with copy that says nothing is the tell.

### `serif_italic_accent` — the mixed-typeface accent word *(medium)*
The signature 2026 hero move: a heading set in a sans/grotesque with **one
word flipped into a serif italic**, usually in the accent color — "The
platform that is *effortless*," "cut from *silence*." Detected as `italic`
beside a serif face, or the `not-italic` flip used to pop a single word back
out of an italicized run (you only write `not-italic` to do exactly this).
- **Why slop:** the defaulted "make the headline feel art-directed" gesture,
  pasted onto any hero regardless of meaning. It's the editorial equivalent
  of gradient-clipped text — emphasis as decoration, not because that word
  earns it.
- **Better:** let one typeface and real hierarchy (weight, size, space)
  carry emphasis; if you mix faces, do it because the brand's voice calls
  for it, on a word that matters.

### `trendy_default_font` — the new Inter *(medium, corroborator)*
The free, ubiquitous it-fonts reached for to look un-default: **Geist**
(Vercel's default), **Space Grotesk**, **Instrument Serif** (the runaway 2026
editorial-serif default), **Bricolage Grotesque**, **Syne**, **Fraunces**,
**Satoshi**, **General Sans**, **Cabinet Grotesk**, **Clash Display**.
(Space Grotesk, Instrument Serif, Geist, Syne, and Fraunces are the tightest
cluster — the ones that most reliably read as generated.)
- **Why slop:** these have simply replaced Inter as the unthinking "make it
  look designed" pick. Any *one* is a perfectly good deliberate choice — this
  is a constellation corroborator, never a standalone verdict. (Premium paid
  faces cited as the *cure* for slop — Söhne, Untitled Sans, GT America — are
  deliberately not flagged: picking one is a choice, not a default-grab.)
- **Better:** the same test as Inter — is the face paired and tuned for *this*
  brand, or grabbed because it's the current default? Instrument Serif in
  particular now signals "AI editorial" the way Playfair did a year ago.

### `accent_border_card` — the colored single-side card border *(medium)*
A card with a colored top or left edge (`border-t-4 border-violet-500`).
Called out in the wild as "almost as reliable a sign of AI-generated design
as em-dashes." Detected only when a thick side-border width **and** a
border-color co-occur — a bare `border-t-2` is everyday UI and stays quiet.
- **Why slop:** the model's reflex for "give the card a little color" — a
  decorative accent stripe with no semantic job, identical on every card.
- **Better:** if a card needs emphasis, earn it with content hierarchy or a
  full surface treatment; reserve a colored edge for a real status (a stat
  that's down, a plan that's selected).

### `colored_glow` — the soft accent glow *(medium)*
A colored, large-blur, zero-offset box-shadow or drop-shadow used as a glow
(`shadow-[0_0_40px_8px_rgba(139,92,246,0.45)]`, `shadow-violet-500/30`),
typically behind the hero CTA.
- **Why slop:** the "make it pop" glow — the softer 2026 descendant of the
  neon-on-dark accent, applied for vibes rather than to signal focus.
- **Better:** use shadow for genuine elevation; let the accent color do its
  job at full opacity on the element itself, not as a halo.

### Judgment-only tells (no regex — read the page)
- **Vibe lavender** (`violet-400/500`, `#a78bfa`): the desaturated descendant
  of the purple gradient — a single accent now, not a full sweep. Caught by
  `neon_accent`, but weigh it as *one* signal, not the slam-dunk `#667eea`.
- **Badge above the H1:** a small pill/eyebrow ("✨ Now with AI") centered
  above the hero headline — the default opening move of a generated landing.
- **Numbered 1–2–3 step row:** "01 Connect / 02 Configure / 03 Ship." Fine
  when the steps are real and sequential; slop when it's filler structure.
- **Stat-banner row:** a row of big numbers ("10k+ users · 99.9% uptime").
  Only slop when the figures are vague or invented — a row of *real,
  specific* figures (lead times, prices, GSM) is honest and stays clean.
- **Motion monotony:** every element fading in with the identical timing and
  easing, or no hover states at all — buttons that snap instead of easing.
  Intentional motion varies by role. Two specific generated signatures: a
  **bounce/elastic easing** on UI elements (reads dated and tacky), and
  **scale-or-rotate-on-hover applied to an image** as the default "make it
  interactive" move.
- **shadcn/ui defaults straight out of the box:** the default radius, border,
  and `muted-foreground` greys across an entire UI with no theming read as
  generated. shadcn is a fine foundation — *untouched* shadcn is the tell.

---

## Copy & content

### `copy_cliche` — generic marketing voice *(low individually, telling in aggregate)*
"Supercharge your workflow," "Your all-in-one platform," "Scale without
limits," "Build the future of X," "Seamlessly," "Unlock," "Effortless,"
"best-in-class," "cutting-edge," "next-gen," "Elevate," "Empower,"
"revolutionary." Plus leftover **Lorem ipsum**, **"Most Popular"** pricing
badges, and generic fake testimonials ("This changed how our team works!"
— Jane D., CEO).
- **Why slop:** grammatically perfect, totally forgettable, says nothing
  specific about the product.
- **Better:** concrete, specific copy in a real human voice — what it does,
  for whom, in plain words.

### Hedging language *(judgment)*
"may help you," "can potentially," "designed to assist" — vague qualifiers
that dodge commitment.
- **Better:** say what it does, plainly.

### Em-dash cadence *(judgment — aggregate only, never a lone flag)*
More than a couple of em-dashes per paragraph of body copy is a recognized
AI *writing* cadence — the same tell in prose that the colored-edge card is in
layout. **Do not auto-flag em-dashes:** they're standard, correct punctuation
and legitimate copy uses them constantly. Only note it when a page's copy is
*saturated* with them alongside other copy tells, and even then frame it as
corroboration, not proof.
