# Question bank: Detailed mode

The rounds are in order. Each round is one AskUserQuestion call with at most 4 questions. Before each round, drop any question that's already answered (by the user, by the repo, or by an earlier answer), and merge rounds if they end up short.

The example options below show the **shape** of an option. Never copy them as they are. Rewrite every option for this subject, using what step 2 found. Every option must avoid the banned slop patterns.

---

## Round 1: Purpose

| Header | Question | Option shapes | Type |
|---|---|---|---|
| `Goal` | What should a viewer do or feel when it ends? | Understand what the product does in one watch / Want to try it now (go to a URL) / Remember the launch and share it / Trust it: proof, numbers, real use | single |
| `Audience` | Who is this for? | Tailor to the product: e.g. "Developers who already use X" / "Team leads choosing a tool" / "Existing customers hearing about a new feature" | single |
| `Platforms` | Where will it be posted? | X / LinkedIn feed (16:9) · Reels / TikTok / Shorts (9:16) · Website hero, looping (16:9, muted) · Square feed (1:1) | multi |
| `Length` | How long? | 6–10 s bumper / 15–20 s / 30–45 s / 60–90 s explainer. Recommend based on the goal and the platform | single |

When several platforms are picked, ask (or decide) which one is **primary**. The video is composed for that one, and the others are adaptations listed in the brief.

## Round 2: Story

| Header | Question | Option shapes | Type |
|---|---|---|---|
| `One line` | Which line is the whole video about? | 2–3 specific drafts written from the known facts, e.g. "Your test suite, from 11 minutes to 40 seconds". Never generic (S-T8). Other lets the user write their own | single |
| `Arc` | How should it unfold? | Real-time demo: one task start to finish / Before and after: the old way, then the new way / One object transforms through the whole video / A real user's moment | single, with previews |
| `Moments` | Which 2–3 moments must be shown working? | The product's actual capabilities, from the repo or site. Allow at most 3 (S-P4) | multi |
| `Ending` | How does it end? | On the best moment, then a clean logo lockup / A concrete URL or command to run / Loop seamlessly back to the first frame (S-S5) | single |

## Round 3: Look

| Header | Question | Option shapes | Type |
|---|---|---|---|
| `Direction` | Which visual direction? | 3 distinct, tailored directions, each with an ASCII key-frame preview (example below) | single, with previews |
| `Palette` | Which colours? | Brand palette found in the repo (Recommended, with hex codes) / 2 proposed palettes. Every option is near-black and off-white plus one accent, never pure #000 / #FFF (S-L1). Preview: a swatch list with roles | single, with previews |
| `Type` | Which typefaces? | Brand fonts found in the repo / 2 proposed pairings (one display face and one UI face, S-T5) with a sample line in the preview | single, with previews |
| `Mood` | Light and mood? | Dark stage with a warm key light / Bright, paper-like daylight / Product colour fills the frame. Tailor to the subject | single |

ASCII preview example, for a direction option:

```
┌────────────────────────────────────────────┐
│                                            │
│   $ ship deploy                            │
│   ▸ building 14 routes ......... 0.8s      │
│   ▸ live → acme.dev                        │
│                                            │
│                        From push to live   │
│                        in under a second.  │
└────────────────────────────────────────────┘
 Terminal fills 60% left, type sits low right.
 Hard cut in on the first keystroke.
 #0E0F12 / #F3EFE6 / accent #3DDC97
```

## Round 4: Brand and assets

| Header | Question | Option shapes | Type |
|---|---|---|---|
| `Logo` | Which logo? | `<path found>` (Recommended) / I'll add a file (give the path in Other) / No logo in the video | single |
| `Product` | How should the product appear? | Real screenshots or recordings I'll provide / Capture it from the running app / Clearly stylised, abstracted UI (not a fake copy, S-P1) / 3D model of the hardware | single |
| `References` | Any references to follow? | A brand guidelines doc or link (Other) / Videos you like, with links (Other) / None, your call | single |
| `Avoid` | Anything to keep out? | A competitor's look (name it) / Particular colours / Stock footage / People or faces. Tailor to the subject | multi |

## Round 5: Motion and sound

| Header | Question | Option shapes | Type |
|---|---|---|---|
| `Pacing` | What energy? | Calm and deliberate: shots of 3–5 s, long holds / Confident: 2–3 s shots, holds on results / Punchy: 1–2 s cuts on the beat, with 1–1.5 s holds on key results | single |
| `Motion` | How do things move? | Weighted springs with no bounce / Crisp ease-out, fast in and soft land / Slow camera drift, with elements fixed in space | single |
| `Audio` | What's on the soundtrack? | Music only / Music plus voiceover / Silent with captions / Sound-design led (UI clicks, hits) | single |
| `Music` | What kind of music? | 2–3 tailored descriptions with tempo, e.g. "Dry, minimal percussion at 110 BPM, the hit lands on the reveal" (never generic synth pads, S-A1). Ask only if there's music | single |

## Round 6: Build and constraints

The build stack is fixed (plain HTML/CSS/JS, rendered to MP4 with ffmpeg), so there is no renderer question. If all the questions below are already settled, skip the round and go straight to the closing chat question.

| Header | Question | Option shapes | Type |
|---|---|---|---|
| `Track` | Where does the music come from? | I compose it in code to fit the cuts, with the hits on your key moments (Recommended) / I'll give you a track (path or link in Other). Ask only if there's music | single |
| `Deliverable` | Which files? | One MP4 (H.264) per format: 16:9 / 9:16 / 1:1. Ask only when several platforms were picked; otherwise it's one MP4 and there's nothing to ask | multi |
| `Captions` | Captions? | Burned in / Separate .srt / None (no voiceover) | single |

Then ask one plain chat question: "Anything that must appear, or must never appear, that we haven't covered?" Take it as the last input before step 5.
