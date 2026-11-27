# video.md template

Copy this structure into `video.md`. Replace every `<...>` with a concrete value, and delete the guidance lines in italics. Don't leave a section empty: if one truly doesn't apply, write "None: <reason>".

---

```markdown
# <Working title>

Status: <DRAFT (not approved, do not build) | approved YYYY-MM-DD> · Brief mode: <Detailed | General direction | Your call>

<!-- Do not build anything from this file while the status says DRAFT. Building starts only
     after the user has approved both the direction (style frames) and this brief. -->

This file is the single source of truth for building this video. Build it with the
`video-build` skill, which reads it together with the `slop-video-patterns` skill. If you hit a gap, apply the closest
decision in this file and the slop list's "Instead" column, then note what you decided
under "Build notes → Decisions made during build".

## 1. The one line

<The single sentence the whole video is about. Every beat serves it.>

## 2. Specs

| | |
|---|---|
| Length | <e.g. 24 s> |
| Primary format | <e.g. 16:9, 1920×1080> |
| Adaptations | <e.g. 9:16 at 1080×1920: recompose beats 2 and 4, see §7 Layout> or None |
| Frame rate | <30 / 60 fps> |
| Platforms | <where it's posted> |
| Loop | <yes: last frame = first frame / no> |
| Audio | <music only / music + VO / silent + captions> |
| Deliverables | <e.g. out/launch-16x9.mp4 (H.264, CRF 18), out/launch-9x16.mp4> |

## 3. Audience and goal

- **For:** <who, specifically>
- **They should come away knowing:** <one concrete thing>
- **Then they:** <action, with the exact URL or command if there is one>

## 4. Story

<3–5 sentences describing the arc in plain words: what we see first, how it develops,
where it lands.>

Key moments (at most 3):
1. <moment: what the product visibly does>
2. <...>

## 5. Shot list

*Timings sum exactly to the length. Text on screen is verbatim and gets at least
(words ÷ 3) seconds.*

| # | Time | On screen | Motion | Text (verbatim) | Out | Audio |
|---|---|---|---|---|---|---|
| 1 | 0:00–0:02.5 | <the most striking image, immediately (S-S1)> | <...> | <...> | <hard cut on beat / match cut: X becomes Y> | <downbeat, music starts> |
| 2 | ... | | | | | |

Style frames: beat 1 → `video-brief/frames/01-opening.png`, beat <n> → `02-hero.png`,
last beat → `03-end.png`.

## 6. Copy

| Beat | Text | Min. on screen |
|---|---|---|
| <n> | "<exact words>" | <s> |

Voiceover script (if any), with timecodes:
> <0:03> "<...>"

## 7. Visual system

### Palette
| Token | Hex | Use |
|---|---|---|
| `bg` | <#0E0F12> | <background, near-black, never #000> |
| `fg` | <#F3EFE6> | <all text> |
| `muted` | <...> | <secondary UI> |
| `accent` | <...> | <ONLY for: ...> |

### Type
| Role | Family | Source | Weight | Size @ <res> | Case / tracking |
|---|---|---|---|---|---|
| Display | <...> | <Google Fonts / path> | <...> | <px> | <...> |
| UI / body | <...> | | | <px, min 32px at 1080p> | |

### Layout
- Safe margins: <e.g. 96px on 16:9; 9:16 keeps text out of the top 220px and bottom 380px (platform UI)>
- Framing rules: <where type sits, how the subject is placed, which beat is the one centred moment>
- 9:16 adaptation: <how each beat recomposes>

### Light and depth
<Key light direction, shadows, surfaces. One light source, consistent across beats.>

### Product depiction
<Real screenshots or recordings (paths in §11) / stylised UI (describe how it's abstracted) / 3D (model, materials, camera).>

## 8. Motion language

- Default entrance: <e.g. 24px rise + opacity, 450 ms, cubic-bezier(0.22, 1, 0.36, 1)>
- Springs: <e.g. damping 200, stiffness 120, mass 1 (no overshoot)>
- Stagger: <e.g. 60 ms, hero first>
- Holds: <e.g. 1.2 s on each result>
- Camera: <e.g. one slow push-in per shot, 4% scale over the beat>
- Idle motion: <none / what moves and why>
- Bounce or overshoot: <never / only at beat n>

## 9. Transitions

<The cut grammar: e.g. hard cuts on downbeats. Match cuts at 2→3 (terminal cursor becomes
the play button) and 4→5. No dissolves.>

## 10. Sound

- Music: <character, BPM, key hits and their timecodes, how it ends (S-A4)>
- Source: <`video-brief/music/soundtrack.wav`, composed with make-music.mjs from `video-brief/music/music.json` / the user's file at <path>>
- Grid: <BPM, first downbeat at <s>, bar length <s>, hits at <s, s, ...> (from make-music.mjs's output, or measured from the user's file)>
- SFX: <none / list>
- VO: <none / voice description, file path>
- Captions: <burned-in style / .srt / none>
- Loudness: −14 LUFS integrated, true peak ≤ −1 dBTP

## 11. Assets

| Asset | Path | Status | Notes |
|---|---|---|---|
| Logo | <path> | have | <use the SVG, never redraw (S-P2)> |
| <screenshot> | <path> | have / to capture | <how to capture> |

**To create or obtain:** <item, how to get it, fallback if unavailable>

## 12. Slop guardrails

All patterns in `slop-video-patterns` apply. The highest-risk ones for this video:

| ID | Risk here | Decision |
|---|---|---|
| <S-C1> | <opening on the title> | <open on the terminal mid-command> |

- **Overrides (user-requested):** <ID: what's allowed, and who asked> or None
- **Additions:**

| ID | Banned | Why | Instead |
|---|---|---|---|
| S-Z1 | <...> | <...> | <...> |

## 13. Build notes

- Stack: plain HTML/CSS/JS page in `video/`, built with the `video-build` skill. Libraries: <none / three.js for beat n / GSAP / Lottie ...>
- Check: by measuring the page (`video-build`'s `measure.mjs`), never with screenshots. Moments worth measuring: <timecodes where each beat has settled>
- Review and render: the `video-review` skill; the MP4 is rendered with ffmpeg only after approval → `<output path from §2>`
- Decisions made during build: <empty; the build session appends here>

## 14. Decisions log

| Decision | Source |
|---|---|
| <16:9 primary> | user |
| <palette> | brand files (`tailwind.config.ts`) |
| <music at 110 BPM> | [assumed] |

## 15. Acceptance checklist

- [ ] The most striking image is on screen by 0:02
- [ ] Every text moment stays on screen for at least (words ÷ 3) seconds; nothing smaller than <px>
- [ ] Something new happens every 2–4 s; key results are held for 1–1.5 s
- [ ] Every beat matches its style frame
- [ ] No pattern from the slop list appears, apart from the listed overrides
- [ ] Cuts land on beats; the music ends on a resolved hit on the last frame
- [ ] <Loop: last frame equals the first>
- [ ] <Subject-specific checks>
```
