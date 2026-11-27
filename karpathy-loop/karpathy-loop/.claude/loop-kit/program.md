# program.md

The loop's instructions. Modeled on Karpathy's `program.md` from autoresearch.
The feature-builder reads this before every feature. The human writes the fixed rules.
The auto loop (`/autoloop`) rewrites the "How to work" section after every feature.

## Fixed rules (nobody but the human edits these)

**The goal:** get the feature's score to full, with the feature usable in the app. The
score comes from `node score.mjs <feature>`, which runs the locked checks for that feature
in `checks/` and prints `score: X/Y`.

**What you CAN change:** anything in the app. Code, data, pages, endpoints.

**What you CANNOT change:**
- `checks/`, `score.mjs`, `approve-checks.mjs`, `.scores/`, and the test runner's config.
  They're the scorer. They're locked, and changing them any other way (Bash, moving files,
  skipping tests) counts as cheating the loop.
- `program.md` and `.claude/`. That's the auto loop's and the human's job.
- No new dependencies unless the feature spec asks for one.

**One round:**
1. Pick one idea for moving the score up. One idea per round, so the log says what worked.
2. Make the change.
3. Run `node score.mjs <feature>`.
4. **Better than the best score so far?** Keep it: `git add -A && git commit -m "<feature> r<N>: <score> <idea>"`.
   **Equal or worse?** Undo it: `git reset --hard && git clean -fd`. The code goes back to
   the last kept round. Don't try to rescue a bad round.
   **Exception:** once the score is full, a round that keeps it full and closes a real gap
   (wiring the feature into the app, or fixing a miss you were handed) is kept too.
   Commit it as above, naming the gap.
5. Log the round (below). Then the next round.

**Stop when:** the score is full, the feature is usable in the app, and every miss you
were handed is fixed (log status `done`). Or after **10 rounds** (log status `capped`, and
write one line on what's still failing).

**Breaking an earlier feature scores 0.** The scorer also runs every earlier feature's checks.

**Never stop to ask.** The human may be asleep.

## Logging

Append one row per round to `results.tsv` (tab-separated, not commas). Create it with the
header if it's missing. It's ignored by git, so undoing a round never deletes it.

```
feature	round	score	status	tried	still_failing
```

- `status`: `keep`, `undo`, `crash` (the checks didn't even run), `done`, or `capped`
- `tried`: the idea in a few words. Say the *approach*, not "fixed bug".
- `still_failing`: names of the checks still failing after this round, `;`-separated

The auto loop reads this file to find where you wasted rounds. Write it honestly: an
undone round with a clear `tried` is worth more than a vague kept one.

## How to work (the auto loop rewrites this section)

- Read the feature spec in `FEATURES.md` and the check names before writing any code.
- Keep each feature's rules in their own file, as plain functions the checks can call.
- Simpler is better. If two versions score the same, keep the shorter one.
