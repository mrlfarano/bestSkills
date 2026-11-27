# <Working title> — Creative Brief

<!-- Every field must be filled. Write proposals where the user didn't decide, and list them under Open questions. -->

## One-liner
<One sentence: length, format ("scroll-driven cinematic documentary"), the arc, and where it ends.>

## Goal & audience
- **Purpose:** <pure experience | brand/product | educational | event>
- **Primary audience:** <e.g. design jury: craft, originality, polish>
- **Emotional target:** <two poles, e.g. awe ↔ thrill>. The rhythm is tension → release → silence.

## Narrative
- **Story:** <the span, from → to>
- **Voice:** <narrator and register, e.g. omniscient documentary voice, short declarative lines, never addresses the website or tells the reader to scroll>
- **Structure:** <N> chapters, each with its own visual world, separated by <transition type>.
- **Frame device:** <the setup (chapter), how it stays alive (readout/trajectory/recurring image), the payoff (final chapter). The payoff is never given away earlier.>
- **Climax:** Chapter <N>: the single biggest moment on the page. It gets the longest pin and the page's one unique device.

### Chapter flow
| # | Chapter | Era / setting | Beat | Signature moment | Pull line (closing line into the next chapter) |
|---|---------|---------------|------|------------------|------------------------------------------------|
| 0 | **<Opening / preloader>** | — | <loading *is* the first beat> | <e.g. the counter becomes the HUD> | <line> |
| I | … | … | … | … | … |
| … | | | | | |
| N | **<Ending>** | … | … | <closing image> | — (silence) |

- **Ending:** <what is on screen in the final frame>. No CTA, credits, replay, or footer in view; the HUD and chrome fade out. Credits live at `/credits`, linked from the HUD.
- **Pacing:** about <30–40> s of reading per chapter; the climax is the longest.

## Visual direction
- **Medium:** <real/archival photos | 3D | illustration | hybrid>. **Stand-ins:** <allowed? where>, labelled on `/credits`.
- **Aesthetic:** <e.g. cinematic dark, grain, volumetric light>
- **Accent:** <color> for <HUD values, one key word per chapter, flares>. **Peak:** chapter <N>. At most one accent word per chapter elsewhere.
- **Typography:** <display face class> at monumental scale for narration; <mono/sans> for HUD data.
- **Transitions:** <film burns / cuts / frame-jumps…>. Flicker stays at or under 3 flashes/s.
- **Match-cut motif:** <one recurring shape (ring, frame, line) that carries every cut by locking onto a feature in each chapter's image>
- **Media treatment:** <pinned full-screen stills with scroll push-in, image sequences scrubbed by scroll, etc.>

## Interaction
- **Model:** scroll-driven; scroll scrubs media, type reveals, and HUD values. No scroll-jacking.
- **Direction:** <which chapters are vertical, which sideways, and why>
- **Narration delivery:** <big kinetic type revealed word by word; complete by ~65% down the screen>
- **Persistent hooks:**
  - **HUD:** <fields>. Values only move forward; it is born from the preloader readout.
  - **Progress:** <e.g. a trajectory from start to end>
- **Set pieces:** <launch moment, arrival/climax device, closing pull-back… at most one per chapter>
- **Audio:** <ambient only, opt-in toggle | none>
- **Libraries:** <allowed OSS, e.g. Lenis for smooth scroll>

## Platform & quality bar
- **Mobile:** full parity. Same story and signature moments, adapted to touch and portrait crops.
- **Accessibility:** `prefers-reduced-motion` swaps scrubbing, swoops, flashes and parallax for crossfades or hard states (sideways chapters stack vertically). WCAG AA contrast for all narration and HUD values; text over photos sits on a scrim. Tap targets ≥ 24 px (44 px preferred).
- **Performance:** LCP < 2.5 s; animate only transform/opacity; the scroll loop idles when nothing moves.
- **Stack:** <e.g. Next.js + Tailwind>

## Stitch designs
<Filled in by the story-site / stitch steps: project ID, section contract, screen table, master screen ID.>

**Section contract:**
- Chapters are `<section id="ch-0">` … `<section id="ch-N">` with `data-chapter`, in brief order, each carrying its HUD state as `data-*` attributes.
- Each transition divider is its own element between sections, labelled `A → B · <from> → <to>`.
- Gradients bleed between chapters with no hard seams.

## Decisions
- <YYYY-MM-DD> — <decision> (<asked | defaulted>)

## Open questions
1. <…>
