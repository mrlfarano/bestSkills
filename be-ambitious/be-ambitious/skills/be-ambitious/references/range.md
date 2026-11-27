# Range: from verbs to a crew

Range is the heist-film move: before the job, assemble people with skills that don't usually sit together. With subagents this is now cheap, so use more fields than you would have hired.

## 1. Nouns to verbs

(From *The Art of Innovation*, Kelley & Littman.) Rewrite the deliverable as what it does, including who for, under what constraint.

| Noun | Verbs |
|---|---|
| A QBR deck | Get busy people to believe a story about cause and effect, and decide under uncertainty, in 30 minutes |
| A homepage | Make a stranger trust you and act within ten seconds |
| A bug fix | Restore a promise users relied on, and make sure it can't silently break again |
| A job description | Persuade the right few people to self-select in and the rest out |
| An onboarding flow | Get someone to their first success before their motivation runs out |
| A research summary | Tell a decision-maker how much to trust each claim |
| A pitch | Make an investor feel the market is moving and you're the one positioned for it |
| A docs page | Get a developer from zero to working code without asking anyone |

## 2. Verbs to fields

| Verb | Fields with a method for it |
|---|---|
| Believe a story | Journalism, rhetoric, trial law, documentary editing |
| Cause and effect | Econometrics, epidemiology, root-cause analysis (aviation, NTSB), forensic science |
| Decide under uncertainty | Decision analysis, poker, military planning (wargaming), insurance underwriting |
| In N minutes / at a glance | Editing, information design, signage and wayfinding, air-traffic UI |
| Trust | Hospitality, behavioral economics, security, brand design |
| Act / convert | Direct-response copywriting, retail merchandising, game design (onboarding loops) |
| Not break again | Safety engineering (FMEA), SRE, aviation checklists, formal methods |
| Self-select | Recruiting, marketing segmentation, dating-app design |
| First success | Game level design, teaching (scaffolding), sports coaching |
| Feel momentum | Film trailer editing, music (tempo), sales |
| Find what's hidden | Short selling, forensic accounting, investigative journalism, epidemiology |
| Spatial / physical | Architecture, 3D (Blender), stage design, cartography |

## 3. Seats

Pick the seats the verbs call for; this skill defaults to one **red team** seat (the article says one "might be useful") and looks for one **unexpected** seat. Every seat must change the work: if the obvious field would produce that artifact anyway, drop it. In a Full run, never more than 6 subagents without asking.

**Red team seats:** short seller, forensic accountant, pen tester, hostile peer reviewer, competitor's PM, regulator, a churned customer's support history, chaos engineer. Security seats work only on code or systems the user owns, in a local or sandboxed copy; never probe third-party or production systems.

**Unexpected seats** (the "that's odd, but…" pick; these are the skill's suggestions): game designer for a B2B flow, trailer editor for a deck, epidemiologist for a bug pattern, cartographer for an org chart, 3D in Blender for a homepage or interior, NTSB investigator for an outage. A seat is unexpected only if its method is new to the task; renaming an ordinary method ("epidemiology" for `git bisect`) doesn't count.

For a high-quality deck (article): analyst, journalist, editor. If it's presented: add a motion and audio designer. A red team might be useful: short seller, forensic accountant.

## 4. Activities, not role-play

Role-play makes transcripts weirder without making results better. Each seat gets a concrete activity and produces an artifact.

| Seat | Wrong (costume) | Right (activity → artifact) |
|---|---|---|
| Short seller | "As a short seller, I'm skeptical of growth" | Rebuild revenue from raw billing data, find where reported and actual diverge → list of gaps with numbers |
| Journalist | "Write this like a journalist" | Find the single most surprising true number and draft the headline and lede → one paragraph + its source |
| Editor | "Edit this like an editor" | Cut to one idea per slide, kill any slide whose decision isn't clear → cut list and new order |
| Forensic accountant | "Look at this like an accountant" | Tie every number to source, flag ones that don't reconcile → reconciliation table |
| Epidemiologist | "Think like an epidemiologist" | Build case definitions for the bug, plot incidence by version/OS/cohort, find patient zero → incidence chart + first bad commit |
| Game designer | "Design it like a game" | Map the first 5 minutes as a level: goal, first win, difficulty curve, where players quit → annotated flow + drop-off points |
| Blender/3D | "Make it 3D" | Model the space, render from three angles with real lighting → renders the user can react to |

## Subagent brief template

```
You are one seat on a crew working on: <task>.
Ambition brief: <path or pasted brief>
Your seat: <field>. Your activity: <one concrete activity>.
Raw material: <paths, queries, access>.
Produce: <artifact>, saved to <path>. Report the evidence for each claim
(query, file:line, source URL). Do not write opinions in character; do the
work this field does and report what you found, including what contradicts
the brief.
```
