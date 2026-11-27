# Claude Code Video Workflow — Resource Pack Source

Everything from the "build your own video workflow" video: the skills and the helper agent.

## What's here

| Folder | What it is | Where it's covered in the video |
|---|---|---|
| `skills/slop-video-patterns/` | List of banned "AI slop" video patterns. Used whenever a video is planned, built or reviewed | L3 |
| `skills/video-brief/` | Asks you questions (detailed / general direction / Claude decides) and writes `VIDEO.md`, the plan for the video. Also makes sample frames and the music: composed in code to fit the cuts (`scripts/make-music.mjs`), or your own track | L3, L6 |
| `skills/video-build/` | Builds the video as code from `VIDEO.md` (templates, scripts, library notes). Doesn't render. Opens the review when it's done | L4, L6 |
| `skills/video-review/` | Makes a contact sheet of the whole video and checks it, then opens a viewer to play the video code, leave timestamped notes, send them in one batch, then Approve & Render | L5, L6 |
| `agents/video-fixer.md` | Sonnet sub-agent that handles every small fix (text, sizes, colours, timing) from the review notes | L5 |

## Installing

Copy everything into a project's `.claude` folder (or `~/.claude` to use it in every project). Install all four skills together: they use each other's files.

```
your-project/
  .claude/
    skills/   ← contents of skills/
    agents/   ← contents of agents/
```

## Requirements

- **Node.js 22 or newer.** The scripts rely on a feature older versions don't have. Check with `node --version`.
- **Google Chrome.** On Windows, or if Chrome is installed somewhere unusual, set the `CHROME_PATH` environment variable to Chrome, Chromium or Edge.
- **ffmpeg** (includes ffprobe), for the final render and for checking music.

No npm packages are needed.

## Using it

1. Run `/model` and pick Opus. Effort high is what we used; medium works too
2. `/video-brief` → answer the questions → review `VIDEO.md`, the sample frames and the music
3. Start a **new session** → `/video-build`. When it's done, the review opens by itself
4. Leave notes in the viewer and send them → when it looks right, Approve & Render
