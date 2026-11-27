# Source notes

Felix Rieseberg, *How to be more ambitious: A tutorial for humans with models*, 13 Oct 2026.
https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/

Paraphrased notes, with where each idea lives in this skill.

## Framing

- Model capabilities are uneven ("astounding in some directions, while inadequate in others", Terence Tao). Some people are flying with these tools; many only use them for trivia or to soften an email.
- Four kinds of ambition: **Speed** (same work faster; well understood, skipped), **Altitude**, **Depth**, **Range**. Advice isn't model-specific.
- Prerequisite for **all** of them: the model needs a computer, the ability to install software, and data access (MCP connectors or similar). → SKILL step 0 "Missing prerequisites".

## Altitude → SKILL step 1, step 8, `altitude.md`

- Ask what you want to happen next: the goal beyond the goal. From "fix this crash" to "keep the apps crash-free".
- QBR example in three steps: more input ("tell me what changed, why, and what to do"), decisions (three most urgent, with for/against), redesign the process (a better way than a quarterly deck, proven on the company's history, run in parallel for a quarter).
- Best for ultimate outcomes, less for creative work. Signal: you'd otherwise schedule meetings about it. Limit: "go make money" doesn't work alone yet.
- Durable workflows take the human out of the loop, and usually need workflow changes: fetchable crash reports, version-to-commit mapping, access to Windows/macOS/Linux to reproduce and verify.

## Depth → SKILL step 2, step 4, `depth.md`, `judges.md`

- Push toward the tools, methods, media and knowledge of the best professionals, until they might learn from the work.
- Use the same instruments as the best (databases and statistical models, not markdown tables; models change vocabulary, not method, when told to act professional).
- Pick unreasonable goals and call them reasonable (200 ms, not 5 s; "it's solvable, keep going").
- Challenge what you know with raw data ("we believe churn is an onboarding problem; reproduce that from raw data").
- Produce new knowledge (simulate customers from logs, find the earliest unknown churn signal, show it predicts unseen data).
- Use an outside judge, ideally a tool the model can run.
- Meta-prompt: "I want a deeper version of this task, not a bigger one" plus four questions (what a top pro would do that I'm not asking; rawest material; methods and tools; what besides us shows it's right), then rewrite.

## Range → SKILL step 3, `range.md`

- View the work through more fields than used to be economical; heist-film crew assembly. Multi-agent setups make it easy. Where most of the "magic" is (e.g. using Blender to render interior design).
- Replace nouns with verbs (*The Art of Innovation*). A QBR is getting busy people to believe a cause-and-effect story and decide under uncertainty in 30 minutes.
- Assemble the crew: analyst, journalist, editor; motion and audio designer if presented; red team of short seller and forensic accountant.
- Stakes prompt for finding the crew: "The deck needs to be amazing, otherwise aliens will blow up Earth. What kind of team will humanity get together?"
- Avoid role-play: use the framing to find fields and techniques, then do what that field does.
- Range takes creativity; ideas come from seeing others' work (Alex Albert rendering interiors in Blender led Felix to consider 3D for his homepage, even though he'd made video games).

## "We have been here before" → SKILL "When it feels impossible"

- Self-efficacy: belief in one's ability predicts accomplishment. We tend to trust ourselves only in narrow disciplines: Michelangelo, a sculptor, didn't want to paint the Sistine Chapel.
- Locke & Latham (35 years of research): specific, hard goals beat "do your best". Patrick Collison's "Fast" list: audacious goals and tight deadlines.
- Hacks: believing it's possible (Dantzig solving two open problems he took for homework), watching someone else do it (Bannister's four-minute mile; the first official sub-two-hour marathon, with the runner-up also under two hours), permission to fail (*The Inner Game of Tennis*; Linux as "just a hobby").

## What this skill adds beyond the article

The article coaches a human writing prompts. This skill has the model apply each technique to itself and then execute: it writes the ladder, the depth answers and the crew, launches the crew as parallel subagents doing real field activities, builds the judge before the work and reports against a baseline, makes one more method-changing iteration on a miss, scores itself with an audit and fixes low scores, builds durable plumbing for the next run, and turns the self-efficacy hacks into concrete moves for when a target feels impossible. It also adds guardrails: deeper not bigger, the literal ask as the floor, and no outward-facing action without a yes.

Other additions, marked *(skill)* in SKILL.md: the Skip/Light/Full tiers, the default red-team and unexpected seats, the existence-proof search, the judge-first-with-baseline rule, guardrails as part of the judge, "Name the wall", the two-methods rule before lowering a target, all domain tables in the reference files, and the checks on rewrite output (numeric target, fallbacks for missing data, every seat must change the work). The last set came from a blind A/B test against a plain "be ambitious" prompt, where the skill won narrowly (66 vs 63) but lost points for an unnumbered target, scaffolding padding and decorative seats. After those fixes, a second blind three-way test scored the revised skill 79, the original 66 and the plain prompt 59; its remaining weaknesses led to the floor-relative target, the independent judge and the priority-order checks.
