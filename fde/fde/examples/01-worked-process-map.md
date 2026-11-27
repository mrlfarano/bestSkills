# WORKED EXAMPLE — Process Map

**Northgate Property · Maintenance Request Triage**

*Filled-in version of `templates/process-map-template.md`. Teaching notes marked 📝 — delete these from your own.*

---

## Header

| | |
|---|---|
| **Business** | Northgate Property (independent letting agency, 22 staff, ~1,400 managed properties) |
| **Process name** | Maintenance request triage |
| **Department / team** | Property Management |
| **Person(s) observed** | Marie T. (primary), brief second session with Dev K. |
| **Their role** | Property Manager |
| **How long they've done it** | Marie: 6 years. Dev: 2 years. Priya (not observed): 8 months. |
| **Date observed** | Tue 14 Oct — 09:00–12:00 |
| **Time observed** | 3 hours (Marie), 40 min (Dev, following day) |
| **Number of cases watched** | 14 (Marie), 4 (Dev) |
| **Observer** | [name] |
| **Version / status** | v2 — corrected by Marie 16 Oct |

> **📝 TEACHING NOTE**
> Two things here that beginners skip. **First, a second observer** — Dev, 40 minutes. Where two people who do the same job describe it differently, you've found either an undocumented rule or an inconsistency costing money. Both turned up here. **Second, "corrected by Marie."** The map is v2, not v1. v1 was wrong.

---

## 1. The process in one paragraph

> A tenant reports something broken. It arrives by email (~60%), by phone (~25%, logged as a note by reception), or through the tenant portal (~15%). A property manager reads it, works out what's actually wrong, checks whether it's been reported before, looks up the property and landlord in PropMan (the management system), decides how urgent it is, decides which trade is needed, checks whether the landlord's spending threshold means approval is required, finds an available contractor, raises the job, and replies to the tenant with a timescale. Roughly 180 a week across three people.

---

## 2. Volume and cost baseline

| Measure | Value | How I got it |
|---|---|---|
| Cases per day | 36 avg | PropMan job records, 12-month export |
| Cases per week | 180 avg (240 in Dec–Feb) | Same |
| Cases per year | 8,640 | 180 × 48 |
| People doing this job | 3 | |
| **Minutes per case (timed)** | **11.4 avg** (range 3–41) | **Stopwatch, n = 18 cases** |
| Total hours per week across team | 34.2 | 180 × 11.4 ÷ 60 |
| Loaded hourly cost | £22.18 | £29,000 ÷ 1,700 × 1.3 |
| **Weekly cost of this process** | **£759** | |
| **Annual cost of this process** | **£36,432** | £759 × 48 |
| Error rate | 6% | "How often does one come back?" — Marie said "one in fifteen or so"; verified against PropMan rework flags |
| Cost to fix one error | £36.68 weighted avg | See breakdown below |
| **Annual cost of errors** | **£19,000** | |
| Turnaround time (request → job raised) | 4 hrs (no approval) / 1.5 days (approval needed) | |
| Current backlog | 40–60 open, higher Mondays | |
| Is volume growing? | **Yes — +18% last year** | Portfolio grew from 1,190 to 1,400 properties |

**Error cost breakdown:**
```
518 errors/year (6% of 8,640)
├─ 173 involve a wasted contractor callout @ £95   = £16,435
└─ 345 admin rework only, ~20 min @ £22.18/hr      =  £2,549
                                          TOTAL     ≈ £19,000
```

**TOTAL ANNUAL COST OF THIS PROCESS: ~£55,400**

> **📝 TEACHING NOTE**
> **"Stopwatch, n = 18"** is doing a lot of work. Marie *estimated* 5 minutes per request. The real average was 11.4. That gap is normal and it's in both directions — people underestimate routine work and overestimate annoying work. If you ask instead of timing, your entire business case is built on a number that's out by 2×.
>
> Also note **volume is growing 18%**. Hold onto that. It becomes the hard money in the ROI (§5 of the report).

---

## 3. Systems involved

| System | What it's used for | Can we connect to it? | Notes |
|---|---|---|---|
| Outlook (shared inbox) | ~60% of requests arrive here | **Yes** — Graph API / MCP | Shared mailbox `maintenance@` |
| PropMan | Property, tenancy, landlord records; job raising | **Yes** — has a REST API, included in licence | **Confirmed with vendor in week 1** |
| Tenant portal | ~15% of requests | Yes — writes into PropMan | |
| Contractor scheduling (Trades Diary) | Availability | **Unknown** — no public API | ⚠️ Risk. May need a workaround. |
| "Maintenance Tracker" (Excel, on shared drive) | ??? | N/A | See §7 |
| WhatsApp (Marie ↔ 2 contractors) | Informal urgent chasing | **No** | Deliberately out of scope |

**Where does the data live, and is it allowed to leave the building?**
> UK-hosted. Director confirmed third-party AI processing is acceptable provided the provider offers a DPA and data isn't used for training. **To be confirmed in writing before build.**

**Any personal data involved?**
> **Yes** — tenant names, addresses, phone numbers, and occasionally health information ("my mother is on oxygen, the power keeps tripping"). GDPR applies. Flagged to director. See report §7.1.

> **📝 TEACHING NOTE**
> Three things beginners miss and all three are here:
> **"Confirmed with vendor in week 1."** Never assume a system is connectable. Find out before you promise anything.
> **The unknown API (Trades Diary)** is written down as a risk rather than glossed over. Unknowns you've named are manageable; unknowns you've hidden kill projects in month three.
> **The health information.** Nobody mentions this in a kickoff meeting. It surfaces because you're watching real requests go past. It changes what you're legally allowed to build.

---

## 4. The steps, as they actually happen

### Step 1 — Open the request
| Field | |
|---|---|
| **What triggers it** | Email arrives / portal submission / reception logs a call |
| **System used** | Outlook, portal |
| **What they do** | Open it, skim it |
| **What comes out** | Nothing yet |
| **Time taken** | 0.4 min |
| **How often** | Every case |
| **If it goes wrong** | Missed email — happens, tenant chases |

**"Why is this step here?"** — *"It's just how they come in."*
**Answer quality:** ⭐ Real reason

---

### Step 2 — Read it and work out what's actually broken
| Field | |
|---|---|
| **What they look at** | The tenant's own words |
| **What they decide** | What the actual fault is |
| **What comes out** | A mental classification |
| **Time taken** | **2.2 min** |
| **If it goes wrong** | Wrong trade sent → wasted callout £95 |

**"Why is this step here?"** — *"Because half of them don't say what's wrong. They say 'the kitchen is making a noise' or 'it's freezing in here'. You have to work out what they actually mean."*
**Answer quality:** ⭐ Real reason — **this is the AI step**

**Notes:** Marie re-read 4 of 14 requests twice. Two she phoned the tenant about. The free text is genuinely ambiguous.

---

### Step 3 — Check if it's been reported before
| Field | |
|---|---|
| **System used** | PropMan job history |
| **What they decide** | New issue / duplicate / recurrence of an unfixed problem |
| **Time taken** | 0.6 min |
| **If it goes wrong** | Duplicate job raised, contractor sent twice |

**"Why is this step here?"** — *"Because tenants chase. They'll email three times in a week about the same boiler."*
**Answer quality:** ⭐ Real reason

**Notes:** Marie recognises repeat properties from memory. Dev searches every time. **Marie is faster and occasionally wrong.**

---

### Step 4 — Look up the property and tenancy
| Time | 0.6 min · PropMan lookup · Every case |
**"Why?"** — *"Need the address, the landlord, and whether they're still in contract."*
**Quality:** ⭐ Real reason — **pure lookup, no judgement**

---

### Step 5 — Check the landlord and their approval threshold
| Field | |
|---|---|
| **What they look at** | Landlord record, management agreement type |
| **What they decide** | Can I just raise this, or does the landlord approve first? |
| **Time taken** | 0.8 min |
| **If it goes wrong** | **Job done without approval → landlord refuses to pay → agency absorbs it** |

**"Why is this step here?"** — *"Every landlord has a limit in their agreement. Most are £150 or £250. Under it we just go. Over it we have to ask."*
**Answer quality:** ⭐ Real reason

**Notes:** ⚠️ **Marie hesitated here.** Then added something not in the agreement. See §6, Rule 1.

---

### Step 6 — Assign urgency
| Field | |
|---|---|
| **What they decide** | Emergency (4 hrs) / Urgent (24 hrs) / Routine (5 working days) |
| **Time taken** | 1.0 min |
| **If it goes wrong** | **Emergency treated as routine → water damage, no-heat complaint, possible legal exposure** |

**"Why?"** — *"Legal obligations. No heating in winter, no water, anything unsafe — that's a 24-hour thing at most. Get it wrong and it's a housing complaint."*
**Answer quality:** ⭐ Real reason — **highest-consequence step in the process**

**Notes:** Marie applies two rules here that aren't written down. See §6, Rules 2 and 3.

---

### Step 7 — Decide which trade is needed
| Time | 0.7 min · Judgement · Every case |
**"Why?"** — *"Obvious most of the time. Sometimes it isn't — 'damp patch on the ceiling' could be roofer or plumber."*
**Quality:** ⭐ Real reason — **AI step, but with a real error cost**

---

### Step 8 — Check contractor availability
| Time | 0.9 min · Trades Diary + occasionally WhatsApp |
**"Why?"** — *"No point raising a job for someone who's on holiday."*
**Quality:** ⭐ Real reason

---

### Step 9 — Copy the request into the Maintenance Tracker spreadsheet 🚩
| Field | |
|---|---|
| **System used** | Excel on the shared drive |
| **What they do** | Re-type date, property, issue, contractor, status |
| **Time taken** | **2.0 min** |
| **How often** | Every case |
| **If it goes wrong** | *Nothing anyone could name* |

**"Why is this step here?"** — *"Sarah set it up. For the monthly report I think."*
**"What would happen if you skipped it?"** — *"...I don't actually know. I've never skipped it."*
**"Who's Sarah?"** — *"She left. 2022."*
**Answer quality:** 🚩🚩 **Nobody knows — dead step, second-highest time cost in the whole process**

> **📝 TEACHING NOTE**
> **This is the single most valuable finding in the audit and it has nothing to do with AI.**
> 2 minutes × 8,640 cases = 288 hours a year = **£6,400**, spent re-typing into a spreadsheet that was last opened in 2022.
>
> It was found by one question — *"why is this step here?"* — and one follow-up — *"what would happen if you skipped it?"*
>
> Notice the hesitation in the transcript. **"...I don't actually know."** That pause is what you're listening for. Every time you hear it, stop and dig.

---

### Step 10 — Raise the job in PropMan and notify the contractor
| Time | 1.1 min · Form filling + template email |
**"Why?"** — *"That's the actual job created."*
**Quality:** ⭐ Real reason

---

### Step 11 — Reply to the tenant with a timescale
| Time | 1.1 min |
**"Why?"** — *"Otherwise they chase. Every time."*
**Quality:** ⭐ Real reason. **Marie: *"Honestly if we replied faster we'd get half the emails we get."*** ← quotable

---

### Step 12 — Handle the ones that don't fit
| Field | |
|---|---|
| **What it covers** | Disputes, complaints dressed as maintenance, tenant-responsibility items, mid-sale properties |
| **Time taken** | 15–40 min when it happens |
| **How often** | **~14% of cases** |

**"Why?"** — *"Because some of them just aren't maintenance. Or the tenant's angry and it's really a complaint."*
**Quality:** ⭐ Real reason — **this stays human**

---

## 5. The exceptions

| Exception | How often | What they do | Time cost |
|---|---|---|---|
| Tenant's own responsibility (blocked sink from cooking fat, lost keys) | ~8% | Explain politely, no job raised | 10 min |
| Property mid-sale or changing agent | ~2% | Escalate to branch manager | 20 min |
| Contractor no-show, tenant chases | ~5% | Re-book, apologise, sometimes compensate | 25 min |
| It's actually a complaint | ~4% | Route to complaints process | 30 min |
| Tenant reports 4 things in one email | ~7% | Split into separate jobs manually | 12 min |

**"What's the weirdest case you've ever had?"**
> *"A tenant reported 'a smell'. Turned out to be a dead pigeon in a wall cavity. Took three contractors to find it."*

**"What do you do when you're not sure?"**
> *"Ask Dev or the branch manager. Or ring the tenant. Ringing usually sorts it in 90 seconds but I put it off because it's a phone call."*

**"What comes back to you afterwards because it was wrong?"**
> *"Mostly wrong trade. You send a plumber and it's actually the roof."*

> **📝 TEACHING NOTE**
> The "4 things in one email" exception at 7% is exactly the kind of thing that never appears in a requirements document and quietly breaks an automated system. An agent that assumes one request = one job will silently drop three-quarters of those tenants' problems.
>
> Also note the honesty in *"I put it off because it's a phone call."* You only get answers like that once someone has stopped performing for you. That's the payoff for the first 30 silent minutes.

---

## 6. Undocumented rules ⭐

| # | The rule, stated explicitly | How I found it | What breaks if ignored |
|---|---|---|---|
| **1** | **Any property in the Ashworth portfolio (41 properties): call the landlord before raising ANY job, regardless of cost or urgency.** | Marie hesitated at step 5, then explained | **Legal.** Ashworth took Northgate to a tribunal in 2021 over a £180 job done without consent. Not in his management agreement — it's an informal arrangement made after the dispute. |
| **2** | **Anything mentioning water — leak, drip, damp, "wet patch" — is bumped to Urgent minimum, even if the tenant calls it minor.** | Asked "are there any cases you treat differently?" | Water damage compounds. A £90 fix becomes a £4,000 ceiling replacement. Marie learned this "the hard way" in 2019. |
| **3** | **No heating between Nov–Mar is Emergency, not Urgent, if the tenant is elderly or has children under 5.** | Same question | Legal duty of care + reputational. **Marie knows which tenants these are from memory. It is recorded nowhere.** |

**"Are there any customers or cases you treat differently?"**
> *"Ashworth, obviously. And anything with water I don't mess about with. And there's a few tenants I know are elderly — Mrs Bhatt on Carlisle Road, the Ogunse family — if their heating goes in January that's an emergency, I don't care what the system says."*

> **📝 TEACHING NOTE**
> **This paragraph is why the job exists.**
>
> Rule 1 is the company-card refund rule in a different industry. An agent built from the written management agreements would raise jobs on Ashworth properties without calling him, and Northgate would be back in a tribunal inside a month. **Nothing in any document would have revealed it.** It came from one hesitation and one follow-up question.
>
> Rule 3 is worse, and it's the finding to lead with in the presentation. It isn't just a rule — **it's a person-shaped single point of failure.** The list of vulnerable tenants exists only in the memory of one employee who has been there six years. If Marie leaves, Northgate has a legal duty it can no longer discharge and won't know until something goes wrong.
>
> That finding is worth money to this business **whether or not they ever automate anything.** Say so.

---

## 7. Dead steps and suspected workarounds

| Step | The non-answer given | Hypothesis | Recommendation |
|---|---|---|---|
| **9 — Maintenance Tracker spreadsheet** | *"Sarah set it up. For the monthly report I think."* Sarah left 2022. | Built for a report that no longer exists. PropMan now produces the same data natively. | **Verify nobody uses it, then delete the step. £6,400/year, immediately, no software.** |
| 3 — Marie's memory-based duplicate check | *"I just remember the repeat ones."* | Faster than Dev's method but inconsistent between staff | Standardise via automated check |

**Verification done:** Shared drive file properties show **last modified 11 March 2022**. Confirmed with the branch manager and the finance lead — **neither knew it existed.**

> **📝 TEACHING NOTE**
> Don't just report the suspicion — **verify it.** Thirty seconds checking the file's last-modified date turned "I think this might be pointless" into "this has provably not been opened in over three years." One is an opinion. The other is a decision the director can act on in the meeting.

---

## 8. Waiting and handoffs

| Handoff | From → To | Typical wait | Why |
|---|---|---|---|
| Approval request | Manager → Landlord | **1.5 days avg, up to 5** | Email, landlord replies when convenient |
| Job raised → contractor confirms | Manager → Contractor | 3 hrs | |
| Ashworth call | Manager → Landlord | 4 hrs | Phone tag |

```
Total active time   : 11.4 minutes
Total elapsed time  : 4 hrs (no approval) to 5 days (approval)
Waiting             : up to 97% of elapsed time
```

> **📝 TEACHING NOTE**
> 11 minutes of work spread across up to 5 days. **The tenant experiences the 5 days.** Automating the 11 minutes barely touches what the customer feels — but a faster, clearer holding reply does. Note this. It's where "faster turnaround" as a benefit actually lives, and it's why Marie's comment about replying faster matters.

---

## 9. What surprised me

1. **The dead spreadsheet is the second-largest time cost in the whole process** — bigger than any judgement step. The most expensive thing here isn't hard, it's pointless.
2. **The most legally dangerous rule in the business exists only in one person's memory** (vulnerable tenants). Nobody in management knew.
3. **Marie estimated 5 minutes per request. It was 11.4.** She is not careless — nobody can accurately time their own routine work.

---

## 10. Their own view

**"Which part do you most wish you didn't have to do?"**
> *"The spreadsheet. Obviously the spreadsheet."*

**"If you got an extra hour a day back, what would you do with it?"**
> *"Chase contractors properly. Half our complaints are because nobody chased and the tenant found out first."*

**"What do you think would break if this was automated?"**
> *"It'd send a plumber to a roof job. And it wouldn't know about Mrs Bhatt."*

> **📝 TEACHING NOTE**
> In eleven words — *"it wouldn't know about Mrs Bhatt"* — Marie identified the single biggest risk in the entire project, unprompted, for free.
>
> **Always ask this question.** The person doing the job knows exactly where the bodies are, and nobody has ever asked them.

---

## 11. Other people to talk to

| Name | Role | Why | Spoken to? |
|---|---|---|---|
| Dev K. | Property Manager | Second perspective | ✅ 40 min |
| Priya R. | Property Manager (8 months) | Newest — will reveal what's hard to learn | ❌ **Should have** |
| Branch manager | Owns the process | Metrics, escalations | ✅ 20 min |
| Finance lead | | Confirm nobody uses the tracker | ✅ Confirmed unused |
| Director | Decision maker | Budget, data/GDPR approval | ✅ 30 min |

> **📝 TEACHING NOTE**
> Not speaking to Priya is a real gap and it's **written down as a gap rather than hidden.** The newest person is the most useful informant you can get, because everything the veterans do automatically is still visibly difficult to them. Admitting the hole makes the rest of the document more trustworthy, not less.

---

## 12. Real examples collected

| Source | Count | Known outcome? | Anonymised? |
|---|---|---|---|
| PropMan export, last 6 months | 24 selected | ✅ Actual urgency, trade, and outcome | ✅ Names/addresses replaced |
| Of which: normal | 12 | | |
| Of which: edge | 6 | | |
| Of which: nasty | 4 | | |
| Of which: known past errors | 2 | | |

→ See `03-worked-eval-set.md`

---

## 13. Open questions

- [x] Does PropMan have an API? — **Yes, confirmed with vendor**
- [ ] Does Trades Diary have any integration? — **awaiting vendor reply**
- [ ] Written confirmation on third-party AI processing of tenant data
- [ ] Is the vulnerable-tenant list recordable under GDPR, and on what basis?
- [ ] Does anyone anywhere use the Maintenance Tracker? — **verified: no**

---

## 14. Correction log

| Date | Who | What they corrected | Why it matters |
|---|---|---|---|
| 16 Oct | Marie | *"Step 5 and 6 are the other way round — I check urgency first, because if it's an emergency I don't wait for landlord approval at all."* | **Significant.** My v1 had approval gating everything. It doesn't — emergencies bypass it. Building from v1 would have delayed genuine emergencies waiting for a landlord email. |
| 16 Oct | Marie | Added the "4 things in one email" exception (~7%) | Not mentioned during observation; she remembered when reading it back |
| 17 Oct | Dev | *"I don't do the memory thing on duplicates, I search every time"* | Confirms inconsistency between staff |

**Confirmed accurate by:** Marie T. — 16 Oct · Dev K. — 17 Oct

> **📝 TEACHING NOTE**
> **Read that first correction again. This is the single best argument in the pack for sending your map back.**
>
> I watched Marie for three hours and got the order of the two most important steps wrong. Not a detail — the control flow. A system built from v1 would have held genuine emergencies in a landlord-approval queue for an average of a day and a half.
>
> One email, two days later, caught it. **This step costs you nothing and it is not optional.**

---

**Next:** `02-worked-decision-matrix.md`
