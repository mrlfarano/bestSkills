---
name: rate-risk
description: Rate a feature or change Low, Medium or High risk by asking one question, "what happens to a customer if this breaks?", and record it in the feature's rd.md so write-evals and review-loop check it as hard as it deserves. Use before writing evals or building any new feature, when the user asks how risky a change is, how carefully something needs reviewing, or types "/rate-risk <feature or change>". With no argument it rates the current uncommitted diff.
---

# Rate risk

Checking everything at full depth costs time and usage. Checking nothing lets the expensive mistakes through. So match the check to the risk: the more damage a mistake in this feature could do, the harder it gets checked. This skill is the classifier that decides, so neither you nor the user picks the depth by feel.

## The question

**What happens to a customer if this breaks?**

| Level | When it breaks… | Examples |
|---|---|---|
| **Low** | Something only *looks* wrong. Everything still works. | Copy, spacing, colours, a static page, an icon, an empty state's illustration, an internal admin label |
| **Medium** | Something *stops working*, but nobody loses anything. You can fix it later and the customer just tries again. | Search returns nothing, a filter is ignored, a form won't submit, a page 500s, a notification is late, a chart is wrong |
| **High** | A customer *loses* something, or sees something they shouldn't, and you can't take it back. | Charged twice or wrongly, data deleted or overwritten, locked out of their account, another person's data shown, an email or message sent to the wrong person, an order lost or sold twice, a permission check skipped |

Rules for rating:

1. **Rate the worst plausible break, not the likely one.** "It probably works" is not a rating.
2. **Some things are High no matter how small the change**: authentication, sessions, passwords, permissions and ownership checks, payments and money, deleting or migrating data, personal data (who can see it, where it's stored or sent), anything sent to customers (email, SMS, webhooks), and anything that can't be undone.
3. **Anything that writes data is at least Medium.**
4. **Unsure between two levels? Pick the higher one** and say why in one line.
5. **Rate by impact, not by effort.** A one-line change to an ownership check is High. A 500-line new landing page is Low.

## Steps

1. **Find what's being rated.**
   - A feature name → its folder in the specs (`featuresDir` in `.claude/evals.config.json`, default `specs/features/<feature>/`). Read `rd.md` if it exists.
   - A description in the user's words → use it as is.
   - No argument → the current change: `git status` and `git diff` (plus `git diff <main>...HEAD` on a feature branch).
2. **Find what it touches.** Read the code it lands in, or will land in: which data it writes, which users can reach it, whether it handles money, auth, permissions, personal data or messages to customers, and what else shares that code. Don't rate from the feature's name alone; a "profile page" that edits email addresses is an auth change.
3. **Answer the question.** Write down, concretely, the worst thing that happens to a customer if each part breaks. One line each. Then pick the level from the table and the rules above. The feature's level is its highest part's level.
4. **Record it.** If `rd.md` exists, add or update its header row with Edit:
   `| **Risk** | High: <the worst break, one line> |`
   If there's no `rd.md` yet, don't create one; tell the user the rating and that `write-evals` will put it in the RD it writes.
5. **Tell the user** in this shape, then stop. Don't start writing evals or code.

```markdown
## Risk: <feature or change> — <Low | Medium | High>

**Worst break:** <what happens to which customer, one line>
**Why this level:** <the rule or row that decided it, one line>

| Part | If it breaks | Level |
|---|---|---|
| … | … | … |

**What this means for checking:** <the row from the table below>
```

## What each level changes downstream

The other skills read the **Risk** row and adjust. This table is the contract:

| | Low | Medium | High |
|---|---|---|---|
| **write-evals** | Use (U), failure (F), quality (Q) checks, plus design (D) with a mockup | Adds regression (R) and security and privacy (S) checks | Everything in Medium, at least 3 S checks with at least one that actually attacks the running app, and every item on the failure list considered and either checked or explained in **Not covered** |
| **review-loop** | Verifier every round; one reviewer pass after the evals pass. Round cap 3 | Verifier and reviewer every round. Round cap 5 | Same as Medium, plus a final reviewer pass over the whole feature diff before finishing |
| **before merge** | Nothing extra | Nothing extra | Run `first-time-user` on the feature, and suggest the user runs `/code-review high` on the branch and reads the diff of the risky files themselves |

The eval gate (`.claude/hooks/eval-gate.mjs lint`) enforces the write-evals row: an eval missing the categories its risk needs doesn't lint.

## Rules

- The rating can go up at any time (a review finds the change touches auth after all). Going **down** after an eval is approved needs the user's yes, and the eval gate won't let an approved eval's risk change; set the eval back to `In review` first.
- Don't rate to save effort. If the user asks for a lower rating than the rules give, say what the rules give and why, then do what they decide and note their call in the RD.
