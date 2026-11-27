---
name: video-brief
description: Interview the user at the depth they choose (detailed, general direction, or "your call"), then write video.md, a complete, build-ready direction file for a code-rendered video. It covers story, a timed shot list, exact copy, palette, type, motion, sound, assets and build notes, all checked against the banned slop patterns, plus 2–3 style frames for approval when the look isn't already pinned down, and the music track (composed in code to fit the cuts, or the user's own file). Use when someone wants to plan, brief, scope or art-direct a video (launch film, product ad, explainer, motion graphics, social clip) before it's built, says "video brief", "write a video.md", "plan the video", "direction for the video", or asks to start a new video and no video.md exists yet.
---

# Video brief

The output is one file, `video.md`. A fresh session that has never seen this conversation must be able to read it and start building straight away, with no follow-up questions. Everything in it is a **decision with a value**: hex codes, font names, seconds, exact on-screen words, file paths. Adjectives ("modern", "clean", "premium") are not decisions.

This skill plans the video. It does not build it.

> **No building until the brief and the direction are approved.** Until the user has explicitly approved both the style frames (or the visual direction, if there are no frames) and the written `video.md`, nothing gets built. That means no video code, no project scaffolding, no installing renderers or libraries, no rendering, and no handing off to `video-build`, even if the user seems eager or the brief looks finished. The only files this skill may create are the frames in `video-brief/frames/`, the music in `video-brief/music/` and `video.md` itself. If the user asks to start building before approving, ask them to approve first (or to say what to change). An approval is an explicit "approve" answer or message. Silence or moving on to another topic doesn't count.

## Workflow

1. Load the banned list
2. Gather what's already known
3. Ask which mode
4. Interview (depth depends on mode)
5. Decide everything that wasn't asked
6. Slop pass
7. Style frames and approval (when needed)
8. Music
9. Write `video.md`
10. Hand off

---

## 1. Load the banned list first

Before asking anything, invoke the `slop-video-patterns` skill (or read `.claude/skills/slop-video-patterns/SKILL.md`) and read the whole thing. It shapes the options you offer. **Never offer a banned pattern as an option.** For example, don't offer a centred title on a gradient as an opener, a purple-blue "AI" palette, a phone-mockup spin, or a logo-on-gradient end card, unless the user brings it up themselves.

## 2. Gather before asking

Don't ask for anything you can find yourself. Check:

- **The request:** is the subject, product, length, platform or mode already stated?
- **An existing `video.md`:** if there is one, read it and ask whether to revise it or start over.
- **The project:** README, logo files (`*.svg`, `logo*`), font files, colour tokens (CSS variables, Tailwind config, theme files), screenshot or footage folders, brand guideline docs.
- **The product**, if it's public and the user named it: its site gives you real copy, real features and real visuals. Never send the user's private details to outside services.

Keep a short private list of what's **known** and what's **unknown**. Use the known facts to make every question specific.

## 3. Ask which mode

Make one AskUserQuestion call with a single question and these three options. Keep the meaning; you may tailor the wording to the subject. Skip this step only if the user already named a mode.

- **header:** `Brief depth`
- **question:** "How much do you want to steer this video's direction?"
- **options:**
  1. **Detailed**: "I ask about everything: goal, audience, story, look, brand colours and type, motion, sound and assets. About 5 rounds of questions, and the video ends up exactly how you want it."
  2. **General direction**: "You give me the style and anything specific you're expecting (1–2 rounds). I fill in the rest and flag what I guessed."
  3. **Your call**: "Tell me what the video is about. I decide everything else and show you style frames to approve."

## 4. Interview

### AskUserQuestion rules

- Each call takes at most 4 questions. Each question takes 2–4 options and a `header` of at most 12 characters. "Other" is added automatically, so never add it yourself.
- **Options are real, tailored directions**, never generic labels. For a CLI tool launch, write "Terminal-first: the command typed in real time, then a hard cut to the result", not "Tech style". For a skincare brand, write "Macro texture: slow push-ins on the product surface under a warm key light", not "Elegant".
- Put your recommendation first and add "(Recommended)" to its label.
- Use `preview` for visual choices (style direction, composition, palette): an ASCII mockup of the key frame, or a swatch list with hex codes and roles. Previews only work on single-select questions.
- Use `multiSelect` for choices that can go together, such as platforms, must-have moments and things to avoid.
- **Confirm, don't ask.** When step 2 found something, put it in an option. For example: "Use the brand palette from `tailwind.config.ts`: #0E0F12 / #F3EFE6 / accent #FF5B1F (Recommended)".
- Ask open-ended facts as a plain chat message and wait for the reply. That covers the subject, the one-line message, product names and claims, which have no sensible set of options.
- Every round builds on the answers before it. Don't repeat a question that has already been answered, directly or indirectly.

### Mode 1: Detailed

Work through the rounds in [references/question-bank.md](references/question-bank.md): Purpose → Story → Look → Brand and assets → Motion and sound → Build and constraints. Drop any question that's already answered. Expect 4–6 rounds. When the rounds are done, check the template: if any field the build needs is still open, ask one more round. In this mode, only minor technical values (exact easing numbers, stagger milliseconds) should be left `[assumed]` in the brief.

### Mode 2: General direction

At most two rounds.

- If the subject or goal is unknown, ask for it first in plain chat.
- **Round A** (one call):
  - **Style direction:** 3 tailored directions, each with an ASCII preview.
  - **Format:** platforms and aspect ratio (multi-select).
  - **Length.**
  - **"Anything specific you're expecting?"** (multi-select): likely must-haves for this subject, such as real product UI, a logo lockup, voiceover, captions, my own music track, or one particular scene.
- **Round B**, only if Round A left a hole the build can't get past. For example, the user picked "real product UI" but you found no screenshots, so ask where to get them.

You decide everything else and mark it `[assumed]`.

### Mode 3: Your call

The only input you need is what the video is about. If the request already says, ask nothing and go to step 5. Otherwise send one plain chat message: "What's the video about, and who is it for?" (the second half is optional). The style frames in step 7 are where the user steers.

## 5. Decide what wasn't asked

Fill every field in the template. Decide like an art director: **one idea, fully committed**, not an average of safe choices.

- **Never guess facts.** Product names, features, numbers, prices, claims and quotes come from the user, the repo or the product's own site. If a fact is needed and unknown, ask or leave it out. Never invent a stat.
- Every decision you make on your own goes in the brief's decisions log, marked `[assumed]`. That way the user and the build session can tell guesses from instructions.
- **The build stack is fixed, so never ask about it or offer alternatives:** a plain HTML/CSS/JS page built by the `video-build` skill (three.js, GSAP, Lottie and similar libraries allowed; no Remotion or other framework), reviewed and rendered to MP4 with ffmpeg by `video-review`.
- Defaults, when nothing points elsewhere:

  | Field | Default |
  |---|---|
  | Format | 16:9 at 1920×1080. Use 9:16 at 1080×1920 if the primary platform is Reels, TikTok or Shorts |
  | Frame rate | 30 fps; 60 fps if most of the video is UI motion or fast camera moves |
  | Length | 20–30 s for a launch or social clip; 45–90 s for an explainer |
  | Audio | Music only, with every on-screen line readable without sound |
  | Music source | Composed in code to fit the cuts (step 8), unless the user gives a track |
  | Loudness | −14 LUFS integrated, true peak ≤ −1 dBTP |

## 6. Slop pass

Do this before making frames and before writing the brief. Check the planned video against **every** pattern ID:

- **Shot list, beat by beat:**
  - Opening: S-S1, S-C1.
  - Every transition: S-X1–S-X4.
  - Every text moment: S-T1 to S-T8. On-screen time must be at least (word count ÷ 3) seconds, with extra time for numbers.
  - Motion: S-M1–S-M8.
  - Product depiction: S-P1–S-P6, plus S-H1–S-H6 for 3D.
  - Pacing: S-S2–S-S5.
  - Ending: S-E1–S-E3.
  - Music: S-A1–S-A4. Cuts land on the beat grid, and the music ends on a resolved hit on the last frame.
- **Visual system:** palette (S-D4, S-L1–S-L4), type (S-T5), decoration and effects (S-D1–S-D7), composition (S-C1–S-C7).
- **Copy:** no generic slogans (S-T8). Every line says something concrete about this subject.

Fix everything that hits. A pattern can only be **overridden** when the user asked for it by name. Write the override into the brief, along with who asked for it. Add project-specific bans (a competitor's signature look, things the user said they dislike) as `S-Z` rows in the brief.

## 7. Style frames and approval

**When:** always in General direction and Your call modes. In Detailed mode, make them when the look exists only in words, meaning there's no brand design system and no reference frames. Skip them if the user supplied frames or a design system that fully defines the look, or if the user says no.

**What:** 2–3 still frames at the video's exact resolution.

- **Default, when the direction is settled:** the 2–3 frames that define the video:
  - the opening frame (what the viewer sees in the first 2 seconds)
  - the hero moment (the subject doing its job)
  - the end frame
- **When the direction is genuinely open** (common in Your call mode): show the hero moment in 2–3 distinct directions, and let the user choose. The brief then uses only the chosen one. Make the directions really different from each other, not the same idea in three colours.

**How:**

1. Write each frame as a self-contained HTML file in `video-brief/frames/` (`01-opening.html`, `02-hero.html`, `03-end.html`, or `direction-a.html` and so on).
   - Use inline CSS. Load fonts from Google Fonts or the brand's own font files.
   - Reference real logos and screenshots by relative path.
   - Use the exact hex values and type settings that will go in the brief. The frames and the brief must agree.
2. **The frames must obey the slop list too.** No corner labels, no glow, no centred title on a gradient, no decoration that carries no meaning.
3. **Render each one to PNG and look at it before the user does**, with headless Chrome at the video's resolution:
   ```bash
   "<chrome>" --headless --hide-scrollbars --window-size=1920,1080 \
     --screenshot="$PWD/video-brief/frames/01-opening.png" "file://$PWD/video-brief/frames/01-opening.html"
   ```
   `<chrome>` is `$CHROME_PATH` if it's set; otherwise on macOS `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, on Windows `C:\Program Files\Google\Chrome\Application\chrome.exe` (use the full Windows path in place of `$PWD` there), and on Linux `google-chrome` or `chromium`. If there's no Chrome, use `npx playwright screenshot --viewport-size=1920,1080 <file> <out.png>`. Read the PNG and check it against the slop list. Also check that the text would still be legible scaled down to a 360px-wide phone. Fix and re-render until it passes.
4. **Show the frames.** If the Artifact tool is available, publish one private page with the frames side by side, each labelled with its beat and timecode, and give the link. Otherwise, give the absolute paths of the PNGs.
5. **Get approval** with AskUserQuestion:
   - For a settled direction: "Approve these frames (Recommended)" or "Adjust" (the user describes changes in Other).
   - For alternatives: one option per direction, with a one-line description of each.
   - Iterate with small changes. Only start over if the user asks.

## 8. Music

Skip this step if the video has no music. The track is settled now, before `video.md` is written, so §5 and §10 can give the build exact timings.

**The user gave a track** (a file path or a link they sent): copy it into `video-brief/music/` and keep the original where it is. Check its length with `ffprobe` and, if ffmpeg is installed, its loudness (`-af ebur128=peak=true`). Ask for the BPM if you don't know it. Find the first downbeat where the sound starts: `ffmpeg -i <file> -af silencedetect=n=-50dB:d=0.1 -f null - 2>&1 | grep silence_end | head -1`. If it's shorter than the video, say so now.

**Otherwise, compose it in code** with `scripts/make-music.mjs`, which has no dependencies. Read [references/music-score.md](references/music-score.md) first: it covers the score format, the instruments, how to keep the track from sounding generic, and a full example.

1. **Plan it from the shot list.** Pick the BPM and `lead` so every beat start in §5 lands on a bar or a beat; move a draft beat boundary by a few frames if that's what it takes. The arrangement follows the story: a sparse opening, everything in on the hero moment, room for the holds, and a resolved hit on the last frame (S-A4). No pads or synth wash (S-A1). The character, tempo and hits come from the interview, or are `[assumed]`.
2. Write the score to `video-brief/music/music.json`, with `length` set to the video's exact length.
3. Run it:
   ```bash
   node .claude/skills/video-brief/scripts/make-music.mjs video-brief/music/music.json
   ```
   It writes `video-brief/music/soundtrack.wav` and prints the grid: BPM, the first downbeat, every bar's start and every hit's time. Those are the numbers for §5's cut times and §10.
4. You can't listen to it, so check what you can: that the printed grid matches the shot list, that the length is right, and, if ffmpeg is installed, that `ebur128` shows no clipping.
5. **The user approves the track together with the brief** (step 9). Give the WAV's absolute path and two lines on it: the tempo, the instruments, and where the hits land. To change it, edit the score and re-run. Never edit the WAV directly.

## 9. Write `video.md`

Follow [references/video-md-template.md](references/video-md-template.md) section by section. Save it at the project root unless the user names another place.

- **Self-contained.** The build session reads `video.md` and the slop skill, and nothing else from this conversation. Never write "as discussed" or "the style we chose". Write the style itself.
- **Concrete values only:** hex codes, font family and weight, sizes in px at the video's resolution, durations in seconds, easing as `cubic-bezier(...)` or a spring config, verbatim copy.
- **The shot list adds up.** Beat timings must sum exactly to the total length. Every beat has a time range, what's on screen, its motion, its verbatim text, its transition out and its audio cue.
- **Assets are real.** Run `ls` on every asset path to confirm it exists. Anything missing goes under "To create or obtain", with a fallback the build session can use without stopping.
- **Frames are linked:** each style frame is referenced from the beat it belongs to.
- **Write it as a draft first:** `Status: DRAFT (not approved, do not build)`.
- **Get the brief and the track approved.** Show the user a short summary covering the one line, the shot list beats with timings, the palette, the type, the music (with the WAV's absolute path) and every `[assumed]` decision, plus the path to `video.md`. Then make one AskUserQuestion call with two questions:
  - **Brief:** "Approve the brief (Recommended)" or "Change something" (the user describes the changes in Other).
  - **Music** (skip it if there's no music): "Approve the track (Recommended)", "Change the track" (the user describes it in Other) or "Use my own track instead".

  Apply the changes and ask again until both are approved.
- Only after an explicit approval, change the status line to `Status: approved YYYY-MM-DD`. Never write `approved` before the user approves. The build skill checks this line.

## 10. Hand off

The final message contains:

- the path to `video.md`
- a summary of 3–5 lines: the one-line message, the format and length, the look, and the most important `[assumed]` decisions
- the frames link or paths, and the music path
- how to start building: "Run `/clear` (or open a new session), then say 'build the video'. The `video-build` skill reads `video.md` from disk, so nothing from this conversation is needed."

Only hand off once the direction, the brief and the track are approved; until then, stay in steps 7–9. Invite changes to any decision. Don't start building the video in this session, even after approval. Building happens in its own session with `video-build`.
