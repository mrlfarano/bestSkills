<!--
Paste everything below this comment at the top of your project's AGENTS.md, or CLAUDE.md if that is the instruction file this repo uses (create one with /init if you don't have it).
Replace the {{…}} paths with where your plans live. /sweep relies on the first rule's "in progress" exception.
-->

- If notes, plans or instructions disagree with the app, follow the app and point out the mismatch in your reply. The exception is a plan marked "in progress": that's where the app is going, so follow the plan. When you finish a plan, change its status to done.
- Leave notes, TODOs and plans you weren't asked about alone. If you notice one that looks relevant, list it at the end of your reply instead of acting on it.
- When the user asks for a new feature that isn't one of the tickets in {{specs/tickets/}}, compare it with the existing plans ({{specs/prd.md}}, {{specs/tickets/}}) first. Flag any overlap or conflict and ask whether they still want to go ahead before building.
