# Flow: story-site screens (full journey, variants, connect, polish)

Use this flow to design a scroll-story site from `brief.md`. Every screen is the **whole journey on one long desktop page**, so the build can pull it apart chapter by chapter. Read `brief.md` before every prompt. Build each prompt from it: the chapter's title, era or setting, beat, and signature moment, plus the visual direction. Don't invent sections, CTAs, nav, cards, or footers.

Write long prompts to a scratch file and pass them with `--prompt "$(cat file)"`.

## 1. Generate the full-journey screen

```bash
stitch generate screen --new-project "<Title>" --title "Landing — Full Journey" --device DESKTOP \
  --prompt "$(cat prompt.md)" --json > gen.json
```

Prompt skeleton (fill every <…> from the brief):

```
"<Title>" — <one-liner>. Awwwards-calibre art piece, not a product: no navigation bar, no buttons,
no CTAs, no footer, no cards, no feature grids. Mood alternates <pole A> and <pole B>.
<Narrator> voice delivered only as text.

PLATFORM: Web, Desktop-first, one long vertical scroll page.

VISUAL DIRECTION:
- <aesthetic with hex background>, <texture: grain/halation/vignette>.
- Full-bleed <medium> imagery, treated with <treatment>.
- <Accent name> (<hex>) used sparingly: HUD values, one key word per chapter, <flares>.
- Typography: <display class>, uppercase, huge display sizes for narration lines; <mono> for HUD data.
- Chapter dividers look like <transition, e.g. film-burn cuts with light leaks and sprocket edges>.

PERSISTENT UI (fixed over every section):
- HUD: <fields with START values>, thin hairline rules.
- Progress as <path>: <where, tick marks per chapter>.

PAGE STRUCTURE:
0. <Opening>: <what fills the first viewport>.
1. Chapter I — <title> (<era>): <image>. Kinetic headline: "<line>". Small caption: "<caption>".
… one numbered item per chapter, ending with the closing image and "then silence: empty, nothing after."
```

**Review the PNG before anything else.** Download `data.imageUrl` (append `=w1400`), downscale it with ffmpeg, and slice it into 1500 px tiles. Look for drift from the brief: cards, CTAs, footers, wrong chapter order, overflowing headlines, or the wrong imagery for a chapter. **If it drifted, re-prompt to fix it rather than accepting it.** Fix with `stitch edit screen <id> --prompt "<targeted change>. Keep everything else unchanged."`.

## 2. Variants

```bash
stitch generate variants --project <pid> --screen <id> --count 3 --creative-range EXPLORE \
  --aspects LAYOUT,IMAGES,TEXT_FONT --prompt "Explore alternative cinematic compositions … keep the same
  chapter order, narration lines, palette with sparing accent, persistent HUD, progress path, and dividers.
  No navigation, buttons, CTAs, cards, or footer." --json
```

Leave `COLOR_SCHEME` and `TEXT_CONTENT` out of `--aspects`: the brief fixes the palette and the copy. Check each variant for headline overflow (wide display faces break words mid-line) and re-prompt if needed.

## 3. Connect every screen (so transitions can be built)

Run this edit on **each screen individually**. **Passing several IDs to `stitch edit screen` merges them into one screen.**

```
Make the chapters read as one continuous connected story in this exact order, so the page can later be
built with smooth scroll transitions: <0 Opening → I … → N …>.
1) Wrap each chapter in its own full-width section element with id ch-0 … ch-N and data-chapter
   attributes, in that order, with each divider as its own element between them.
2) Label every divider as a handoff: '0 → I · <from> → <to>', 'I → II · …', … (keep the "A → B · x → y" format).
3) Blend the bottom edge of each chapter into the top of the next with a matching background gradient so
   there are no hard seams: <describe each bleed>.
4) Keep the fixed HUD values progressing monotonically chapter by chapter (<sequence>) and the progress
   marker advancing.
5) Make sure every display headline fits inside the viewport width with no clipped or overflowing words.
Keep this variant's own layout, typography and imagery direction and all copy otherwise unchanged.
Do not add navigation, buttons, CTAs, cards or a footer.
```

**Verify the result in the HTML, not the screenshot.** Run `stitch get screen <newId> --json`, download `htmlCode.downloadUrl`, and grep it:
- `id="ch-N"` appears once per chapter, in order.
- Every divider label is present.
- `<section … data-*>` attributes carry the HUD state per chapter.
- The HUD's static values are the *start* state.

## 4. Polish the master

Pick the master (or ask; if the question times out, take the strongest climax and say so). Then send targeted edits, one concern each:
- **HUD start state:** the full-page screenshot is rendered *after* the page script runs, so it shows the HUD's end state. Check the static HTML; if the HTML itself has end values, fix it to the start values.
- **Match-cut motif:** one thin recurring shape at a consistent position in every chapter, locked onto a feature of each chapter's image. At each chapter's end it is already the size it opens the next chapter with.
- **Continuity data:** each section carries `data-year/alt/dist/vel/epoch` (or your HUD's fields) and the HUD script reads a matching state map. The numeric field must only rise.
- **Imagery fixes:** wrong or reused images in montage frames (Stitch often reuses one image for several plates).
- **Divider color temperature:** each divider's burn bridges the colors of the two chapters it joins.

## Gotchas

- **Multi-ID edits merge screens.** Always edit one screen at a time.
- **In-place edits sometimes don't persist.** The response says "updated", but the downloaded HTML hasn't changed. Re-fetch with `--no-cache` and grep the HTML. If it's unchanged, re-run the edit. Sometimes an edit returns a *new* screen ID: read `data.updated.outputComponents[].design.screens[].id`, and fall back to `data.updated.id`.
- **`find screens` lags.** A screen fetched by ID with `get screen` is there even if `find screens` doesn't list it yet.
- **Wide display faces** (extended grotesks) overflow even after "fit inside the viewport". Ask for an explicit cap, e.g. `font-size: clamp(48px, 7.5vw, 104px); max-width: 90vw`, then verify.
- **Stitch generates its own imagery,** and the images are AI-generated. Real assets get swapped in during the build. If the user accepts a generated image, download it into the repo (`imageUrl` + `=w2400`) and label it on `/credits`.
- **Record everything in `brief.md` → Stitch designs:** project ID, section contract, screen table, master ID, and a dated Decisions entry. Use `stitch url` for links; never construct them by hand.
