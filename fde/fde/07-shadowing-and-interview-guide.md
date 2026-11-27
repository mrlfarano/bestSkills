# 07 — Shadowing & Discovery: Exactly What To Say

*The single highest-value skill in this job, broken down into words you can use.*

---

## Why this is the hard part

The whole role rests on one uncomfortable fact:

> **Most people cannot tell you what they need.**

They'll describe something they've already imagined instead of the problem they're actually having. And the people who do the work aren't being unhelpful — **they just need to complete their job.** They want the output to come out as easily as possible. They don't look at the process itself, because to them the process is invisible. It's just what their hands do.

Palantir hit the extreme version of this with intelligence analysts, who literally could not tell them anything. Their solution — build something rough, get told it's wrong, write down every single thing you're told, go away and build that — is still the method, because it's the only one that works.

Your version of that is: **watch first, then show them something rough, then write down everything they say is wrong with it.**

---

## Before the session

### Logistics
- [ ] Confirm time, place, and **who specifically** you'll be sitting with
- [ ] Confirm they know you're coming and why *(nothing worse than surprising someone with a stranger watching them work)*
- [ ] Ask what time of day is busiest — **go then**, not at the quiet time
- [ ] Bring paper and pen. A notebook is less intrusive than a laptop.
- [ ] Ask about recording in advance, not on the day

### Mental prep
- [ ] Write your hypothesis down so you notice when it's wrong
- [ ] Learn the industry's vocabulary
- [ ] Accept that you'll understand about 40% of the first hour. That's normal.

### The thing to sort out beforehand
**Find out whether the person knows this might lead to automation.** If they don't and you let it slip mid-session, you'll lose them. Better to have the manager tell them honestly in advance.

---

## The opening (first 3 minutes)

Say something close to this, in your own words:

> "Thanks for letting me sit with you. Quick context on why I'm here: I'm trying to understand how this work actually gets done — not how it's written down, because those are usually different. I'm not assessing you or your performance, and I'm not here to report on anything.
>
> The most useful thing you can do is just work exactly the way you normally would, including all the shortcuts and the bits you'd normally skip explaining. I'll be quiet for the first stretch, and then I'll come back with a lot of questions that will probably sound obvious to you. That's because I'm the one who knows nothing here.
>
> Is there anything you'd rather I didn't see or write down?"

### Why each part is there
- **"how it's written down is usually different"** — gives them permission to show you the real version
- **"not assessing you"** — the fear is in the room, name it
- **"including the shortcuts"** — the shortcuts are your findings
- **"obvious questions"** — pre-apologises so they don't get impatient
- **"anything you'd rather I didn't see"** — respect, and it sometimes surfaces something interesting

### If they ask "is this about replacing my job?"
Answer honestly. Don't dodge — they'll know. Something like:

> "Honest answer: the goal is to take the repetitive parts off people, not to remove people. In practice what usually happens is the boring 60% gets automated and the judgement calls stay with the person, because that's the part machines are actually bad at. But I can't promise you what your management decides. What I can promise is that I'll write down what I actually see rather than what someone assumes is happening, and that tends to protect people rather than the opposite."

**If you can't say something like that truthfully, you have a bigger problem than the interview technique.**

---

## Phase 1 — Watch (30+ minutes, say almost nothing)

### What to record
For every step:

| Field | Note |
|---|---|
| Step number | In the order it *really* happens |
| What triggers it | Email arrives? Someone asks? Scheduled? |
| Which system | The actual app they open |
| What they look at | What information do they consult? |
| What they decide | Is a judgement being made? |
| What comes out | A document, a message, a field updated |
| How long | **Time it. Actually time it.** |
| Notes | Hesitation, muttering, sighing, re-checking |

### Things to specifically watch for
- **Copying between systems.** Every copy-paste is a missing integration.
- **Personal spreadsheets, notebooks, sticky notes.** These are the process's real memory.
- **Anything they check twice.**
- **Anything they open "just to look at."**
- **Waiting.** How much of the elapsed time is them waiting for someone else?
- **The keyboard shortcut nobody taught them.**
- **Where they scroll past things.** What they're ignoring is information.
- **Where they slow down.** That's where the judgement is.
- **When they mutter "ugh" or "this one's annoying."** Circle it.

### Rules for this phase
1. **Don't interrupt.** Write questions down and save them.
2. **Don't suggest anything.** The moment you say "you could automate that," they stop demonstrating and start participating in your idea.
3. **Don't nod along to something you didn't understand.** Note it. Ask later.
4. **Watch several cases, not one.** The first one is the demo version. By the third they've forgotten you're there.

---

## Phase 2 — The questions (45 minutes)

Ask these in roughly this order.

### A. Walk it back
> "Can I read you back what I saw, and you tell me where I've got it wrong?"

Read your steps out loud, in order. **They will correct you immediately and precisely.** People who can't describe their process can correct a description of it perfectly. This one question is worth more than any other.

### B. The "why" pass — the core of the job
For each step:
> "Why is this step here?"

And when the answer is thin, go again:
> "What would happen if you skipped it?"
> "Who decided it should work this way?"
> "Has it always been like this?"

**Listen for these answers and mark them:**

| What they say | What it means |
|---|---|
| "That's just how we've always done it" | 🚩 Possible dead step |
| "I think someone set that up years ago" | 🚩 Dead step or lost reason |
| "The system won't let you otherwise" | 🚩 Check whether that's still true |
| "[Person who left] set it up" | 🚩 Nobody owns this |
| "Because otherwise [specific bad thing] happens" | ⭐ **Real rule. Write it down exactly.** |
| Hesitation, then an explanation | ⭐ **Tribal knowledge. Dig here.** |

That last one is the company-card refund rule. **It never comes out unless you ask.**

### C. The exceptions — where the real value is
> "What happens when it goes wrong?"
> "What's the weirdest one you've ever had?"
> "What's the one that takes forever?"
> "How often does one come in that doesn't fit the normal pattern?"
> "What do you do when you're not sure?"
> "Who do you go to when you're stuck?"
> "What comes back to you afterwards because it was wrong?"

**Everyone builds for the happy path. The exceptions are the whole difference between a demo and a system that survives.**

### D. The undocumented rules — ask directly
> "Is there anything you do here that isn't written down anywhere?"
> "If a new person started tomorrow, what would they get wrong in their first week?"
> "What's the thing you know that the process document doesn't say?"
> "Are there any customers or cases you treat differently?"

That last question is startlingly productive. It's how you find "anything on a company card, I just approve."

### E. Their own view
> "Which part of this do you most wish you didn't have to do?"
> "If you got an extra hour a day back, what would you do with it?"
> "What do you think would break if this was automated?"

The last one costs you nothing and often gets you the most important risk in the whole project, for free. **They know where the bodies are.**

### F. The numbers
> "How many of these do you do in a day? A week?"
> "How many people do this job?"
> "How long does the whole thing take, start to finish?"
> "Roughly how often does one go wrong?"
> "What happens when one goes wrong — who fixes it and how long does that take?"

### G. The artefacts — ask before you leave
> "Could you send me five or ten real recent examples — the input and what you decided?"
> "Is there a written procedure document? Can I see it?"
> "Is there anywhere I could see the history of these — a ticket system, a shared inbox?"

**Those examples become your test set.** Getting them later is much harder than getting them now. Agree what needs anonymising before it's sent.

### H. The exit
> "Who else touches this process that I should talk to?"
> "If I write this up, could I send it to you to check?"
> "Anything I should have asked and didn't?"

---

## The three-people rule

You need three perspectives, and they will not agree:

| Who | What they'll tell you | What they hide |
|---|---|---|
| **The executive** (pays) | The strategy, the budget, the pressure they're under | How the work actually happens |
| **The manager** (owns the process) | The official process, the metrics | The workarounds their team uses |
| **The person doing it** (determines success) | What actually happens | Nothing — but only if they trust you |

The third one is the one everybody forgets and the one who decides whether the project succeeds. **Their adoption is the only real measure.**

Where the executive's description and the doer's description disagree, that gap is usually the most valuable finding in your entire audit. Write it down carefully and present it diplomatically.

---

## Reading the room

**Good signs**
- They start showing you things you didn't ask about
- They say "oh, and this is the annoying bit"
- They open their personal spreadsheet in front of you
- They complain about another department
- They correct your write-up in detail

**Bad signs**
- Short answers, no elaboration
- "It's all in the process document"
- They're performing the tidy version
- Their manager is in the room *(politely ask for time one-on-one — say you don't want to take up management's time)*

**If it's going badly:** stop asking process questions and ask about them. "How long have you been doing this?" "What did you do before?" Five minutes of genuine interest usually unlocks the rest.

---

## After the session

- [ ] **Write it up the same day.** Detail decays in hours.
- [ ] Write your three surprises separately
- [ ] Send the map back for correction within 48 hours
- [ ] Send a thank-you that mentions one specific thing you learned from them — it makes the follow-up ask far easier
- [ ] Note every question you wish you'd asked, and add it to your own script for next time

---

## The 20 questions, on one page

*Print this. Take it in.*

**Warm-up**
1. How long have you been doing this?
2. Can you show me a typical one, start to finish?

**Per step**
3. Why is this step here?
4. What would happen if you skipped it?
5. Has it always worked this way?

**Exceptions**
6. What happens when it goes wrong?
7. What's the weirdest case you've had?
8. Which one takes forever?
9. What do you do when you're not sure?
10. What comes back to you because it was wrong?

**Hidden rules**
11. Is there anything you do that isn't written down?
12. What would a new person get wrong in week one?
13. Are there customers or cases you treat differently?

**Their view**
14. Which part do you most wish you didn't have to do?
15. What would you do with an extra hour a day?
16. What do you think would break if this was automated?

**Numbers**
17. How many of these per day/week? How many people?
18. How long does the whole thing take?
19. How often does one go wrong, and what does fixing it cost?

**Exit**
20. Who else should I talk to, and can I send you my write-up to check?

---

**Next:** `templates/process-map-template.md` to write up what you found.
