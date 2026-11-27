---
name: drift
description: >-
  Compare design specs against the current code and report where they have
  diverged. Use when the user asks to check drift, find stale design docs, or
  verify that code matches its specs. The text the user supplied after the skill name. If none was supplied, ask once what to work on, or take the scope from the conversation.
---

# Drift check

Input: a spec file or folder the user named. If empty, use the repo's design folder (`docs/designs/`, `docs/specs/`, `rfcs/`…). Skip `*.review.md` logs, `DRIFT_REPORT.md`, and index files (`README.md`, `SITEMAP.md`).

1. **Fan out.** For each spec, spawn one general-purpose agent, in parallel
   (batches of up to 5). Prompt, with nothing else added:

   > Read the spec at `<absolute path>`. Repo root: `<absolute root>`. Find
   > the code it describes (follow named paths; grep for named symbols,
   > endpoints, and fields if paths are missing). Report only divergences:
   > features in the spec but missing in code, models missing specified
   > fields, hardcoded values where the spec describes logic, different
   > patterns or libraries than specified, and significant behavior in that
   > code area the spec never mentions. Give `path:line` evidence for each.
   > Do not edit files. If nothing diverges, reply `No drift detected.`

2. **Write the report** to `<design folder>/DRIFT_REPORT.md`, replacing any
   previous one:

   ```markdown
   # Drift report · <YYYY-MM-DD>

   ## <spec name>
   - <divergence> · `path:line` · Suggest: update spec | fix code
   ```

   For each divergence, suggest which side should change: update the spec if
   the code is clearly the intended newer behavior, fix the code if the spec
   is `Reviewed` and the code looks like a shortcut.

3. **Tell the user** the report path, the number of specs checked, and the
   specs with the most drift. Do not change specs or code unless asked.
