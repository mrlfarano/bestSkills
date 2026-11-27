# File map

What each file and folder is for. Update it whenever files are added, moved, or removed.

```
CLAUDE.md                      Project instructions + Project config read by skills/agents
.claude/
  settings.json                Registers the checkpoint-gate hook
  hooks/checkpoint-gate.py     Enforces checkpoint gate order for /orchestrator
  skills/                      /orchestrator, /test-planner, /prototype, /review-ui, /adversarial-loop, /design-md-planner
  agents/                      checkpoint-planner, adversarial-reviewer, fixer, ui-visual-reviewer, ui-behavior-reviewer
docs/
  PRD.md                       Product scope, roles, business rules
  DESIGN.md                    Design system (created by /design-md-planner)
  PERMISSIONS.md               Endpoint × role access matrix
  FILEMAP.md                   This file
  CHANGELOG.md                 User-facing change log
  LEARNINGS.md                 Append-only failure log + promoted Rules; read by all orchestrator workers
  decisions/                   One file per deliberate decision (see README.md there)
  checkpoints/                 /orchestrator plans (<slug>.json) + viewer.html progress viewer
  test-plans/                  /test-planner plans (<slug>.json)
  reviews/                     /adversarial-loop debate threads
prototypes/                    /prototype HTML mockups + <name>.states.json scenarios
.playwright/                   Sign-in sessions and review screenshots (gitignored)
```

<!-- Add the app's own files below as they're created. -->
