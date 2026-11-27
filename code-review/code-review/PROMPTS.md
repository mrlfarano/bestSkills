# Prompts to build it yourself

Everything in `.claude/` is ready to copy into your project. If you'd rather have Claude build each piece around your own project, these prompts follow the same steps as the video. Run them in order in Claude Code, inside your project, and review what each one creates before moving on.

They assume a `specs/` folder with one folder per feature, named after the feature, holding an `rd.md` with that feature's requirements. If you don't have that yet, start with:

> Create a specs/features folder. For each feature of this app, make a folder named after the feature with an rd.md that lists its requirements, numbered REQ-1, REQ-2…, with any user-facing text quoted exactly. Read the code to work out what each feature does today. Mark each one Shipped or Planned.

## 1. Rate the risk (video section 6)

> Create a skill called rate-risk. Before I build a feature, it asks one question: what happens to a customer if this breaks? If it only makes something look wrong, the feature is Low risk. If it stops something working but nobody loses anything, it's Medium. If a customer could lose money or data, get locked out, or see someone else's data, it's High. Anything touching auth, payments, permissions, deleting data or personal data is always High. When unsure, pick the higher level. It writes the rating into the feature's rd.md, and the write-evals and review-loop skills use it to decide how strictly to check the feature.

## 2. Write the evals (video section 3)

> Create a skill called write-evals that turns each feature in specs/features into an eval.md file next to its rd.md: the exact checks an agent runs to prove the feature works. Every check needs concrete steps and an observable expected result, and the checks must cover every way to use the feature, every way it can fail, what must not break, quality and accessibility, security, and the design. A High risk feature gets stricter evals than a Low risk one. If the feature has a design, first build it as a single mockup.html page showing every state and the mobile layout, and check the app against that page. Make a template so every eval has the same structure.
>
> Once the evals are written, it must ask me to review the eval.md and the mockup, tell me every decision it made on its own, and open the files for me. It must not build anything until I approve.
>
> Then create two hooks: one that stops the agent from moving forward (no code edits, no approving) until the evals are properly written and I've said yes, and one that stops it from marking the feature as done until the evals pass.

## 3. Write REVIEW.md (video section 4)

> Create a REVIEW.md in the project root with my review rules: what counts as a real failure in this app, how serious each kind of problem is (P0 to P3), what to ignore, how to set up and test the app in a real browser, and how to report a review. Add a section at the bottom called "Rules learned over time" for rules we add later. Then link it from CLAUDE.md with @REVIEW.md so every session, and the /code-review command, loads it.

## 4. Build the review loop (video sections 4, 5 and 7)

> Create a review-loop skill that builds a feature and then checks it against its eval.md. Use subagents with fresh context windows so they don't share the main agent's context and don't just agree with what it did. The main agent is the orchestrator and runs three agents each round: a builder that builds the feature from the rd.md, a verifier that runs every eval in the browser and marks each one passed or failed, and a reviewer that uses the rules in REVIEW.md to find anything the evals missed. Keep looping until all the evals pass and the review finds nothing new. Track the loop in a state.md file: the round, what's still failing. When it hits a decision it can't make on its own, show me a progress report and ask me.
>
> Add these stopping rules: stop after 5 rounds; stop early if the same problem is still there after two rounds of fixes, or if the number of problems hasn't gone down in two rounds, and offer to rethink the approach. After the first round, the reviewer only checks what the last fixes changed and doesn't report anything that's already been reported. Every problem gets a class (the kind of mistake), and the builder fixes that kind of mistake everywhere it shows up, not only where it was found.
>
> When the same problem comes back in a later round, match it to the earlier one. At the end, suggest a one-line rule for the "Rules learned over time" section of REVIEW.md, and only add it if I approve.

## 5. Test as a first-time user (video section 8)

> Create a first-time-user skill that shows me the app from a new user's point of view. It sends a subagent that is blocked from reading the app's code, so it doesn't know what the app is about. The subagent uses the running app in a browser like a first-time user would and finds every place someone might get stuck. Give the test a temporary database so it doesn't touch my real data, and add a hook that stops the agent reading the code, including through terminal commands. When it's done, report everything it found and suggest fixes.

## 6. Fix a bug (video section 8)

> Add to CLAUDE.md: use git, make a new branch for each feature, commit every version that works, and only merge a feature into main when it's done.
>
> Then create a skill called fix-a-bug. When a feature isn't working the way I need it to, I give it the problem. It tries to make the bug happen again by going through the same steps in the running app, finds the cause and checks whether its guess about the cause was right, uses git to find the change that caused it and offers to roll that change back if the bug is serious, then fixes it on its own branch with a test that would have caught it, and reports what it found.
