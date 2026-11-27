<!--
Paste everything below this comment into your project's AGENTS.md, or CLAUDE.md if that is the instruction file this repo uses (create one with /init if you don't have it).
Replace the {{…}} parts. The skills in this pack rely on these four sections.
-->

## MUST NOT TRADE OFF

These are not negotiable for deadlines, scope cuts, "quick fixes" or simpler code. If a change would weaken one, stop and raise it instead of shipping it. If two conflict, the earlier one in this list wins. The review skills grade every finding against this list, so keep it short and specific to this app.

1. **Security and privacy.** Every endpoint and server action re-checks the session and ownership on the server. Passwords are hashed with a slow hash; session and reset tokens are stored only as hashes. Responses never reveal whether an account exists. {{Who may see which personal data.}} Collect no data beyond what the specs allow.
2. **Data integrity.** Never lose or corrupt {{the app's core record: orders, bookings, documents…}}. Uniqueness lives in database constraints; races end in a friendly message, never a 500 or a duplicate row. Side effects (emails, webhooks) never roll back or block the write that triggered them.
3. **Speed.** {{Budgets, e.g. LCP < 2.0 s at p75 on 4G, API p95 < 300 ms.}} No unbounded queries on hot paths, no new dependency without a measured reason.
4. **Availability.** A failing third-party service degrades only its own feature. No request waits on a third party without a timeout.
5. **User experience.** Every interactive element has hover, active, focus and disabled/pending states. Every list has a designed empty state; every form keeps the user's input on error and shows a specific error inline. Users are returned to where they were after login. No dead ends.
6. **Accessibility.** WCAG 2.2 AA: landmarks, labelled inputs, visible focus, keyboard-operable menus and pickers, `prefers-reduced-motion` respected, no horizontal scroll at 360 px.
7. **Quality.** {{Lint, build and test commands}} pass with zero errors and zero warnings. Behaviour is verified in a real browser against a production build before work is called done, including error and empty states. No swallowed errors, no TODO without a `// REVISIT:` note saying when.
8. **Spec alignment.** Code and specs change together. User-facing copy matches the requirements docs verbatim. No feature ships without a requirements doc.
9. **Honesty in the product.** No invented testimonials, reviews, logos, metrics or fake urgency. Demo data stays in the seed script and is labelled as demo.

## Features: risk, evals, review loop

**Specs are the source of truth for behaviour.** Read `specs/CLAUDE.md` first (how specs are written, the feature map from code to feature, and the invariants code must keep), then the relevant `specs/features/<feature>/rd.md`.

**New features start with an eval.** Before writing code for a new feature or a behaviour change:

1. Run the `rate-risk` skill. It rates the feature Low, Medium or High by what happens to a customer if it breaks, and records it in `rd.md`.
2. Run the `write-evals` skill. It writes `eval.md` (and `mockup.html` for UI), as strict as the risk needs, and gets my approval. Build only after my yes.
3. Run the `review-loop` skill to build it. The feature is done only when `node .claude/hooks/eval-gate.mjs check <feature> --run` passes.

The hooks in `.claude/settings.json` enforce this: no code edits while an eval waits for my review, no approval without my yes, and no "done" while the eval fails.

## Reviewing

Every review, including `/code-review`, follows these rules:

@REVIEW.md

## Git workflow

Everything is tracked in git, so any version that worked can be found and restored. No work is left uncommitted when a feature is done.

- **One branch per feature.** Before writing any code for a feature, branch off an up-to-date `{{main}}`: `git switch {{main}} && git switch -c feat/<feature>` (bug fixes: `fix/<short-name>`). Never build directly on `{{main}}`.
- **Commit every working version** on the branch, in small self-contained commits with clear messages. Code, tests and spec changes for the feature go in together.
- **Finish, then merge.** When the feature is done (its eval passes, the gate commands are clean), merge it with `git switch {{main}} && git merge --no-ff feat/<feature>` and delete the branch. `git status` must be clean on `{{main}}` afterwards. Every commit on `{{main}}` is a version that worked.
- If a merge conflicts or a check fails, stop and fix it on the branch; never merge a branch that isn't done.
- When something breaks later, use git to find the change that caused it (`git log -L`, `git bisect`) and `git revert -m 1 <merge>` to roll a feature back. Never reset or force push `{{main}}`.
