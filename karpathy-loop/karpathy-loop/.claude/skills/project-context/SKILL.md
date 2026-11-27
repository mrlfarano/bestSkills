---
name: project-context
description: How this project is put together — what it does, its pages or entry points, data, where things live, conventions and things to avoid. Read before changing any app code so you don't re-explore the project every session.
---

# Project context

Not filled in yet.

<!--
How to fill this in (the first /build or /autoloop does it; you can also ask for it):

- Write it from the real code, not from plans. Explore once, write it down, so no later
  session has to explore again.
- Keep it short: only what saves a new session from exploring. Exact file paths, names of
  functions/components/tables, and line hints for things that are hard to find.
- Delete "Not filled in yet." and this comment, and fill the sections below. Drop a
  section that doesn't apply (a CLI has no pages); add one if the project needs it.
- It grows with the app. After every feature, add what the next feature should reuse (a
  new file, data field, page, helper or convention) and correct anything that went stale.
  /build and /autoloop do this after each feature; builders only report it.
-->

## What it is
<!-- One or two lines: what the app does, who uses it. Stack and versions, test runner. -->

## Pages / entry points
<!-- Each page, route, screen, endpoint or command → the file that holds it. -->

## Data
<!-- Where data lives (DB, files, local storage), the main types/tables, and how the app reads and saves them. -->

## Rule files so far
<!-- Each feature's rules file → what it exports. Helpers worth reusing. -->

## Where things go
<!-- Where new feature rules go (e.g. lib/<feature>.ts), where checks import them from, where types live. -->

## Conventions
<!-- e.g. "today" is passed in, never read from the clock; money is whole cents. -->

## Don't
<!-- Traps a new session would fall into. -->
