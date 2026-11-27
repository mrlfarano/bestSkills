# Reviewing {{App name}}

<!--
TEMPLATE. Copy this file to your project's root as REVIEW.md, then fill it in (or ask Claude:
"Fill in REVIEW.md for this project: read CLAUDE.md, the specs and the code, replace every {{…}},
delete what doesn't apply, and show me the result"). Then link it from CLAUDE.md (see CLAUDE.snippet.md)
so every session, and the /code-review command, loads it.
The section numbers (§2, §3…) are referenced by the skills; keep them.
-->

How to review a change to this app, or the app as a whole: what counts as a real failure, how serious it is, what to leave alone, how to prove it in a real browser, and how to write it up. Use this for every review: a diff, a branch, a PR, "is this ready to ship", or "check the app still works".

The bar comes from `CLAUDE.md` (MUST NOT TRADE OFF, patterns), `specs/CLAUDE.md` (feature map, invariants) and the requirements docs in `specs/features/<feature>/rd.md`. This file doesn't restate them; it says how to check them. When this file and those disagree, they win and this file gets fixed.

## 1. Before you start

Read, in this order:

1. The diff (`git diff {{main}}...HEAD`, or `git status` + `git diff` for uncommitted work) and the list of touched files.
2. `specs/CLAUDE.md`: the feature map (code → feature) and the invariants.
3. The `rd.md` of every feature the diff touches. RDs quote user-facing copy verbatim; you'll check against it.
4. The product doc's non-goals and open questions ({{path, e.g. specs/prd.md}}), if the change adds behaviour.
5. The feature's `eval.md`, if it has one. A change with an approved eval is reviewed against that eval first.
6. §9 of this file (rules learned). Every rule there is a check.

Map each touched file to a feature with the feature map. A touched file that belongs to no feature is itself a finding (§3.8).

## 2. Setup

Always review against a **production build**, never the dev server. Dev servers hide build, caching and bundling bugs and are slower.

```bash
# 1. Gates that need no server
{{lint command}}
{{build / type check command}}
{{test command}}

# 2. A server for hand testing, on its own port, with known test data.
#    Back up the developer's data first and restore it after; it isn't in git.
{{test data setup, e.g. cp -R data evidence/.backups/review && rm -rf data && npm run seed}}
{{start command, e.g. npm run start -- --port 3200}} > evidence/review-server.log 2>&1 &
```

When done: stop the server, then restore the developer's data ({{restore command}}). Never leave the developer with reset data.

Third-party services during review: {{how to keep emails, payments, SMS etc. from going out for real, e.g. "leave EMAIL_API_KEY empty; emails print to the server log"}}.

**Accounts** (after seeding):

| Role | Login |
|---|---|
| {{Admin / owner}} | {{email}} / {{password or how to get it}} |
| {{Regular user}} | sign up fresh: `review-<unix-ts>@example.com` |
| {{A second user, for ownership and privacy checks}} | … |

Use a new account per scenario so runs never collide. Use `example.com` addresses only.

**Evidence** goes in `evidence/review-YYYY-MM-DD/` (gitignored): screenshots, server log excerpts, query output.

## 3. What counts as a real failure

A real failure is something a user or an attacker can observe or trigger, or a broken rule from `CLAUDE.md` or the specs that will cause one. Every finding needs a concrete repro: inputs, account, URL, what you saw, what the spec says should happen. "Might be a problem" without a path to observe it is a question, not a finding (§8).

### 3.1 Security and privacy

- An endpoint or server action that doesn't check the session and ownership itself (relying on the page having checked isn't enough). Prove it: as user B, replay user A's request with A's id and see whether the data changes.
- Personal data ({{which fields: name, email, phone, address…}}) reaching anyone who shouldn't see it. Check what the server **sends** (HTML, JSON, serialized props), not just what renders.
- Login, signup and password reset responses that differ depending on whether the account exists.
- Redirect parameters that accept another origin (`//evil.example`, `https://…`).
- Passwords, session or reset tokens stored in plain text or reversibly. Session cookies missing HttpOnly / SameSite / Secure.
- New personal data collected or stored without the spec allowing it. A new tracker or third-party script.
- Secrets in client bundles or logs.

### 3.2 Data integrity

- Any way to create a duplicate of something that must be unique ({{e.g. two accounts with one email, two orders for the last item in stock}}).
- A race on a unique thing that ends in a 500, a raw error or a duplicate row instead of a friendly message.
- Uniqueness or a limit enforced only in app code with no database constraint behind it.
- Several writes in one action that aren't in a transaction, so a failure or retry half applies them.
- A side effect (email, webhook, payment call) that rolls back, blocks or errors the write that triggered it, or runs before the write.
- Data lost or changed by an unrelated action.

### 3.3 Speed

Measured, not guessed. Budgets: {{e.g. LCP < 2.0 s at p75 on mobile 4G, API p95 < 300 ms}}. How to measure: {{command or tool}}.

- A page or endpoint over budget, or more than 10% slower than on the main branch.
- An unbounded query on a hot path (no limit, N+1 in a loop), client-side fetching where server rendering would do, or a new dependency without a reason.
- A loading state not shaped like the real content (layout shift when it loads).

### 3.4 Availability

- A core flow failing when a third-party service is misconfigured, down or slow.
- An outbound call without a timeout.
- A busy or locked database producing a 500 instead of a clear "try again" message with the user's input kept.

### 3.5 User experience

- A form that clears the user's input on error, or an error that isn't inline and specific. `alert()`, "Something went wrong", raw error text or a stack trace anywhere.
- After login or signup, the user isn't back where they started.
- A dead end: a page with no way back.
- A list with no designed empty state.
- A button with no pending/disabled state while its action runs, so double clicks double submit.

### 3.6 Accessibility

- Horizontal scroll at 360 px on any page or state (menus open, errors shown, long names).
- A control unreachable or unusable by keyboard, or with no visible focus.
- An input without a label.
- Motion that still runs with `prefers-reduced-motion: reduce`.
- Missing landmarks, skipped heading levels, text below WCAG AA contrast.

### 3.7 Quality gates

- Any gate command (lint, build, tests) with an error **or a warning**.
- Browser console errors or server errors during a flow.
- `any` (in TypeScript), a swallowed error (`catch {}` that neither handles nor rethrows nor shows the user something), a TODO without a `// REVISIT:` note saying when.
- A changed flow or copy without the matching test update.
- {{Project-specific patterns that must hold, e.g. "all DB access goes through lib/db.ts"}}.

### 3.8 Spec alignment

- User-facing copy that differs from the RD's quoted copy, even by punctuation.
- Behaviour that changed with no RD change in the same diff.
- Code for a feature with no RD, or for a feature whose eval isn't approved.
- Anything crossing a non-goal, or deciding an open question in code.
- An RD marked Shipped while `node .claude/hooks/eval-gate.mjs check <feature>` fails.

### 3.9 Honesty in the product

- Invented testimonials, reviews, ratings, logos, metrics or fake urgency.
- Demo data outside the seed script, or demo data not labelled as demo.

## 4. Severity

| Level | Meaning | Ship? | Examples |
|---|---|---|---|
| **P0 Blocker** | A customer loses money or data, gets locked out, or sees someone else's data; or a top `CLAUDE.md` priority breaks | No. Fix before merge | Another user's data visible; duplicate order or charge; action without an ownership check; a third-party outage breaks the core flow; 500 on a race; account enumeration |
| **P1 Must fix** | A core flow fails for some users, or a lower priority rule breaks | No, unless the user explicitly accepts it | Input lost on error; generic error copy; no way back; keyboard trap; horizontal scroll at 360 px; gate warning; test failure; copy differs from RD |
| **P2 Should fix** | A real but contained defect with a workaround, or a pattern break that will cause a P0/P1 later | Yes, with a `// REVISIT:` note saying when | Missing hover state on one control; an unbounded query on a cold path |
| **P3 Nit** | Improvement, no user impact | Yes | Naming, a simpler equivalent, a clearer comment |

Rules for assigning severity:

- Severity is set by **impact if it happens**, not by how likely you think it is. A privacy leak that needs two tabs is still P0.
- When a finding touches two rules, use the higher one. When two fixes conflict, the earlier priority in `CLAUDE.md` wins.
- Don't raise severity to get attention or lower it because the fix is hard. If unsure between two levels, pick the higher and say why in one line.

## 5. What to ignore

Don't report these. They're noise, by design, or owned elsewhere.

- **Known limits** listed in an RD's "Edge cases and known limits" that name a planned feature. Report only if the change makes the limit worse.
- **Planned features that aren't built yet.** Absence isn't a bug.
- **Open product questions.** Flag it if code decides one; don't report that it's undecided.
- Shortcuts marked `// REVISIT:` with a condition, unless the condition has now been met.
- Style preferences that match the surrounding code. Formatting the linter doesn't flag.
- Dev-server-only behaviour: hot reload warnings, dev overlays, slower dev timings.
- Generated and output files: {{build output, lock files, evidence/, test results}}.
- {{Deliberate product decisions that look like bugs, e.g. "light theme only", "US formats only"}}.
- Performance numbers from a dev server or a single sample.
- Hypotheticals with no reachable path. If the code is reachable (an exported endpoint or action), it *is* reachable; test it.

## 6. Using the app in a browser

Every review drives the real app. Reading code tells you where to look; the browser tells you whether it's broken. Use `agent-browser` (`npm i -g agent-browser && agent-browser install`, once per machine).

```bash
B=http://localhost:3200
agent-browser --session user open $B/{{a page}}
agent-browser --session user snapshot -i          # interactive elements with refs: @e1, @e2…
agent-browser --session user click @e7
agent-browser --session user fill @e3 "some text"
agent-browser --session user press Enter
agent-browser --session user wait --text "Saved"
agent-browser --session user get url
agent-browser --session user screenshot evidence/review-YYYY-MM-DD/name.png --full
agent-browser --session user console               # browser console messages
agent-browser --session user errors                # uncaught page errors
agent-browser --session user set viewport 360 800  # phone width
agent-browser --session user close
```

- **Re-snapshot after every action that changes the page.** Refs are only valid for the snapshot that produced them.
- **One named `--session` per actor** (`user`, `user-b`, `admin`, `anon`). Sessions keep separate cookies, which is how you test ownership, privacy and races.
- Find things by **role and visible text**. If you can't find a field by its label, that's an accessibility finding.
- After each scenario check `console` and `errors`, and grep the server log for errors. Any hit during a flow is a finding (§3.7).
- Screenshot every finding and every state you claim passes.

### 6.1 Walkthroughs by feature

Run the ones the diff touches. Copy in quotes must appear exactly.

| Feature | Walk | Pass when |
|---|---|---|
| {{feature}} | {{`anon`: open …, click "…", fill … with …}} | {{what you see, exact copy, where you land, what the database holds}} |
| {{feature}} | {{Race: `user` and `user-b` submit the same … at once}} | {{exactly one succeeds; the other sees "…"; no 5xx}} |

### 6.2 Cross-cutting pass, for every changed screen

1. **Keyboard**: snapshot, then `press Tab` through the page. Every interactive element is reachable, focus is visible (screenshot a few stops), menus and pickers work with Enter, Space, Escape and arrows.
2. **360 px**: `set viewport 360 800` and screenshot each state (default, error, empty, menu open). Confirm with `node .claude/skills/write-evals/scripts/shoot.mjs <url> evidence/review-YYYY-MM-DD/<name> --widths 360,1280`, which prints `horizontalScroll` as a measured fact (add `--cookie name=value` for logged-in pages).
3. **Reduced motion**: `set media` to `prefers-reduced-motion: reduce` and confirm nothing animates.
4. **States**: hover, active, focus, disabled/pending on each control the diff touches. Catch the pending state by slowing the request.
5. **Back and refresh**: browser back after a mutation, refresh on a result page, double click the submit. No duplicate rows, no resubmission leading to an error.
6. **Logged out**: open each protected page as `anon`; you're sent to login and come back to the same page after.

### 6.3 Checks outside the browser

```bash
# Read-only queries against the review database (never write to it during a review)
{{e.g. sqlite3 -readonly data/app.db "SELECT … GROUP BY … HAVING COUNT(*) > 1"  /  psql "$TEST_DATABASE_URL" -c "…"}}

# Privacy: what the server actually sends, not just what renders
curl -s http://localhost:3200/{{page}} | grep -iE '@|phone|{{other personal fields}}'
{{curl for the page's data payload, e.g. the JSON API it calls or the framework's serialized props}}

# Busy or failing dependencies: {{how to simulate the database busy or a third party down, e.g. hold a lock from another process, run with a bad API key}}

# Server errors during your session
grep -nE 'Error|Unhandled|Exception' evidence/review-server.log
```

## 7. Testing conventions

- **Production build only** for anything you sign off on.
- **The test suite is the regression check**: {{test command}}. All tests pass, none skipped.
- **New behaviour needs a new test.** Changed copy or flow means updating its test in the same diff. A flow change without its test update is a P1.
- **Evals.** A feature built through `write-evals` is done only when `node .claude/hooks/eval-gate.mjs check <feature> --run` passes. Don't edit an approved eval to make it pass; that's a P0 process finding.
- **Data hygiene.** Back up the developer's data before resetting it; restore after. Queries during review are read only. Test emails use `example.com`. Nothing real is sent from a review.
- {{Kinds of tests this project does and doesn't use, e.g. "No unit tests; ask for an e2e test or an eval check instead".}}
- **Evidence over assertion.** "Verified" isn't evidence. Evidence is the copy you saw, the URL you landed on, the row count, the metric, the screenshot path.

## 8. How to report

Lead with the verdict.

```markdown
## Review: <branch / PR / "working tree"> — <date>

**Verdict:** Ship | Ship after P1 fixes | Do not ship (N blockers)

**Gates:** lint ✅ · build ✅ 0 warnings · tests <n>/<n> (0 skipped) · eval-gate <feature> PASS | n/a

### Findings

#### P0-1 <one line: what breaks, for whom>
- **Where:** `src/api/orders.ts:42`, `/orders/123`
- **Rule:** REVIEW.md §3.1 / CLAUDE.md priority #1 / REQ-4
- **Repro:** session `user-b`, open …, click "…", fill "…" → …
- **Expected (spec):** "<verbatim RD copy or rule>"
- **Actual:** <what you saw: exact copy, status code, row count>
- **Evidence:** `evidence/review-YYYY-MM-DD/p0-1.png`, query output, log line
- **Fix direction:** one or two lines

#### P1-1 …

### Checked and fine
What you exercised that passed (flows, widths, roles), so the reader knows the coverage.

### Not checked
Anything you couldn't run and why. Never leave this out to look thorough.

### Questions
Things that look wrong but need a product decision. Not findings.
```

- Order findings by severity, then by blast radius. Number them `P0-1`, `P1-2`… so people can refer to them.
- One finding per root cause. Five pages leaking the same field through one helper is one finding listing five places.
- Every finding has a repro someone else can follow with no context, and a rule it breaks. No rule, no finding: move it to Questions or drop it.
- Quote copy exactly. Give `file:line` for code.
- Report what you ran honestly: if a test failed, paste the failing lines; if a step was skipped, say so.
- Don't fix things during a review unless asked.

## 9. Rules learned over time

Every time a review misses something that later breaks, or flags something that turns out to be noise, add a rule here so the next review doesn't repeat it. The `review-loop` and `fix-a-bug` skills propose these; they're added only with your yes. Rules are checks, written so an agent can act on them.

Format: `- **YYYY-MM-DD · <area>** — <rule>. *Why:* <what happened>.` Newest at the bottom. Don't delete a rule; if it stops applying, strike it through and say why.

These starter rules come from real misses and apply to most web apps. Keep the ones that fit, strike the rest.

- **Starter · Privacy** — Check what the server sends (the JSON, the serialized props), not just the rendered page, for personal data. *Why:* components often receive the whole database row; fields the UI never shows still reach the browser.
- **Starter · Data integrity** — Race tests need two separate sessions submitting at the same moment, not two clicks in one tab. *Why:* the pending state disables the button in one tab, so a single tab never reaches the database constraint.
- **Starter · Speed** — Never judge speed from a dev server or a single load. Measure a production build over several samples and compare against the main branch. *Why:* dev timings are several times worse and single loads swing by hundreds of ms.
- **Starter · Availability** — Test the database-busy and third-party-down paths on purpose (§6.3). *Why:* they never show up in a normal click-through, so they're never seen until production.
- **Starter · Spec alignment** — Map every touched file to a feature before reviewing behaviour. Code with no feature is a finding even if it works. *Why:* features built without a spec drift into non-goals and collect data nobody agreed to.
- **Starter · Process** — Back up the developer's data before any reset and restore it after. *Why:* local data isn't in git; a reset during a review destroys it with no undo.
