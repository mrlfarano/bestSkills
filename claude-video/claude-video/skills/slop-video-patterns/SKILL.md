---
name: slop-video-patterns
description: The banned list of "AI slop" patterns that make Claude-made videos look generic and cheap. Covers composition, type, motion, transitions, decoration, colour, product shots, pacing, music and endings. Read it before planning or building any code-rendered video (motion graphics, launch films, product ads, explainers) and check finished frames against it during review. Use whenever a video is being briefed, built, polished or reviewed, or when someone says a video "looks AI-made", "looks cheap", "looks like a template", "looks like every other AI video", or "too generic".
---

# Slop video patterns

"Make it look good" and "avoid the generic AI look" don't work: they just swap one default for another. What works is naming exactly what's banned. This skill is that list.

## How to use it

- **Before planning:** read the whole list. Every shot in the shot list has to avoid every pattern here unless the brief explicitly asks for it.
- **While building:** when a scene reaches for one of these defaults, use the "instead" column.
- **When reviewing:** check frames against the list and name the pattern by its ID, e.g. "S-T3 at 0:04". Where a pattern can be checked by measuring the page (sizes, positions, timings, counts), measure it rather than taking a screenshot.
- **Overrides:** a pattern is allowed only when the brief or the user asks for it by name. Write the override into the brief, so it's a decision and not a slip.
- **Building on top:** project- or brand-specific bans go in the "Additions" section at the bottom, with the same format.

---

## Composition and layout

| ID | Banned | Why it reads as slop | Instead |
|---|---|---|---|
| S-C1 | A centred title on a gradient background | The single most common AI-video opening; it says "template" in the first frame | Put the subject on stage (the product, the UI, the object) and let type sit off-centre with intent |
| S-C2 | Labels, tags or tiny text in the corners ("v1.0", "01/05", fake timecodes, brand corners) | A known giveaway of AI-made video; pure decoration | Remove them. Put information where the eye already is |
| S-C3 | Frame borders, rounded "card" frames around the whole shot | Makes video look like a slide or a web page | Full-bleed shots |
| S-C4 | Everything dead centre, every shot | Static and symmetrical with no hierarchy | Vary the framing, and centre only the hero moment |
| S-C5 | Clearing the whole screen for every point, like a slide deck | "Why AI video looks like PPT" | Keep one subject on screen and transform it from shot to shot |
| S-C6 | Busy grids of floating cards or icons with no focal point | Nothing to look at, so nothing gets remembered | One focal element per moment |
| S-C7 | Text or key elements outside the safe area, or under platform UI | Gets cropped or covered on phones and social apps | Keep text inside safe margins for every target format |

## Typography and text

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-T1 | Text on screen too briefly to read | "Nobody is absorbing that text" | At least ~1 second per 3 words, longer for numbers |
| S-T2 | Paragraphs or feature lists on screen | It turns a video into a document | One idea per moment, a few words at most |
| S-T3 | Text too small to read on a phone | Most viewers are on a phone | Check readability at small size (about 360px wide) |
| S-T4 | Text overlapping other text or UI during swaps | The old text hasn't left before the new text arrives | The old text exits before the new text enters |
| S-T5 | More than two typefaces, or a random "techy" font | Looks assembled, not designed | One display face, one UI face |
| S-T6 | Every word animated separately on every line | It's tiring and the meaning gets lost | Animate the key word only |
| S-T7 | Blurry text from scaling | Looks cheap instantly | Scale containers, not rasterised text |
| S-T8 | Generic slogans ("The future is here", "Built for you", "Reimagined") | Says nothing about the product | A specific, concrete line about what it does |

## Motion and easing

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-M1 | Everything fading in | The default entrance in every AI video | Elements arrive with direction: slide, scale, reveal, or a transform from the previous element |
| S-M2 | Linear easing, things sliding at constant speed | Mechanical and lifeless | Springs, or ease-out with weight; a small overshoot at most |
| S-M3 | Bouncy, rubbery easing on everything | Cartoonish on a premium subject | Reserve bounce for one playful moment, if any |
| S-M4 | Everything moving at once | No hierarchy, so the eye has nowhere to go | Stagger, and let the hero move first |
| S-M5 | Dead frames: nothing changing for several seconds | The viewer leaves | Something new happens every 2–4 seconds |
| S-M6 | Constant motion with no rest | Exhausting; nothing lands | Hold key moments (a 1–1.5 second hold on the result) |
| S-M7 | Random jitter, floating or wobbling on idle elements | Reads as filler | Idle motion only if it means something (breathing light, a slow camera drift) |
| S-M8 | Motion that stutters or pops between frames | The preview and render don't match, or a value jumps | Every value is a smooth function of time |

## Transitions

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-X1 | Cross-dissolves between shots | Cross-dissolves "look cheap" | Hard cuts on the beat, or match cuts where one shape becomes the next |
| S-X2 | A whoosh plus a blur on every cut | Template energy | Vary the cuts and earn each transition |
| S-X3 | Spin, zoom-burst or glitch transitions as the default | Stock-template feel | Use the camera or the subject to carry the change |
| S-X4 | Each shot starting from nothing | No continuity, slideshow feel | Each shot grows out of the last one |

## Decoration and effects

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-D1 | Glow on UI, text or edges | The most common "AI premium" fake | Real light: a soft key light, reflections, shadows |
| S-D2 | Generic particle bursts, sparkles, confetti | Filler | Remove them, or use one motivated effect |
| S-D3 | Light sweeps or shine passes across every element | "Mockup, spin, light sweep, slogan" | At most one sweep, on the hero, once |
| S-D4 | Neon gradients, purple-blue "AI" palettes | Every AI product looks like this | A brand palette with one accent colour |
| S-D5 | Glassmorphism panels everywhere | A dated default | Solid surfaces with real depth |
| S-D6 | Decorations nobody asked for (orbs, blobs, grid lines, noise dots) | "Claude adds decorations you never asked for" | Only elements that carry meaning |
| S-D7 | Drop shadows on everything, all the same | Flat and fake | Shadows that match one light source |

## Colour and light

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-L1 | Pure black (#000) backgrounds with pure white text | Harsh and flat | Near-black and off-white with slight warmth or coolness |
| S-L2 | Several accent colours fighting | No hierarchy | One accent, used only for what matters |
| S-L3 | Flat, even lighting on a product or 3D object | Looks like a placeholder render | Key, rim and fill lights; let some of the object fall into shadow |
| S-L4 | Colour that shifts randomly from shot to shot | No identity | A locked palette for the whole video |

## Product and UI depiction

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-P1 | Redrawing the product UI from imagination | It shows a product that doesn't exist | Use real screenshots and assets, or clearly stylised UI |
| S-P2 | Fake or rebuilt logos, logos cropped badly from screenshots | Looks awful, and can be wrong | Use the real logo file, or leave it out |
| S-P3 | "Screenshot in a phone mockup, spin, spring zoom, light sweep, slogan" | The template product video; a stranger still can't tell what the product does | Show the product doing its job: one real action per beat |
| S-P4 | A feature menu: a list of features flashing past | Nothing is understood | Pick 2–3 moments and show each one working |
| S-P5 | UI chopped into fragments too fast to read | Pace without meaning | A shot relay: full device, then the in-page action, then a close-up of the result held 1–1.5 seconds |
| S-P6 | A fake cursor jumping instantly between targets | Breaks the illusion of use | A cursor that moves with natural acceleration and pauses before clicking |

## 3D and hardware product shots

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-H1 | A product spinning on a turntable as the whole idea | The default 3D product shot | The camera moves around a still product with intent: a reveal, a push-in to a detail |
| S-H2 | Plastic-looking materials and no reflections | Instantly cheap | Material that matches the real product (gloss, matte, metal), with reflections from a studio light setup |
| S-H3 | A product floating in a void with no ground, shadow or reflection | Weightless and fake | A surface or contact shadow, or a deliberate soft reflection |
| S-H4 | A camera that whips or jumps around the product | Feels cheap and nauseous | Slow, eased camera moves; one move per shot |
| S-H5 | Wrong proportions or details on a real product | Viewers spot it instantly | A licensed accurate model, checked against reference photos |
| S-H6 | The product exploding into parts for no reason | Overused | Only if the shot's point is "what's inside" |

## Pacing and structure

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-S1 | A slow opening: logo first, then a build-up | The viewer is gone in 2 seconds | The most striking image within the first 2 seconds |
| S-S2 | Every shot the same length | Robotic rhythm | Vary shot lengths on the music's phrasing |
| S-S3 | Every shot the same technique | Monotone | Each shot does something different |
| S-S4 | No clear story: random cool shots | Nothing is remembered | One line the whole video is about, and every shot serves it |
| S-S5 | A loop video whose last frame doesn't match the first | A visible jump at the seam | Make the last frame equal the first |

## Music and audio (music-only videos)

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-A1 | Generic synth pads under everything | The stock "tech" sound | Music with a clear rhythm and character that suits the product |
| S-A2 | Cuts that ignore the beat | Feels unedited | Cuts and hits land on beats; start on a downbeat |
| S-A3 | Music too loud or too quiet, or clipping | Unprofessional | A normal loudness for online video; no clipping |
| S-A4 | Music that just stops at the end | Feels unfinished | End on a resolved phrase or a final hit, timed to the last frame |

## Endings

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-E1 | A logo plus slogan on a gradient as the end card | The same ending as every AI video | End on the product's best moment, then a clean lockup |
| S-E2 | "Coming soon" or generic calls to action with no specifics | Says nothing | A concrete line or none at all |
| S-E3 | A fade to black that drags | Dead air | A cut on the final beat |

---

## Additions (project or brand specific)

Add new bans here in the same format: ID, banned, why, instead. Use the prefix `S-Z` for project additions, e.g. `S-Z1`.

| ID | Banned | Why | Instead |
|---|---|---|---|
| | | | |
