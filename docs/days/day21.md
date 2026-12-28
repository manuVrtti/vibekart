# Day 21 · Launch day: the final audit (Production-readiness audit)

_Module 8 · Capstone: Launch Day (Day 21)_

Check command: `npm run check` (full suite, gives the launch-readiness score)

_Everything at once: the full check, an unseen problem fixed live, and a short demo._

Hook: Day 21. The founder messages: “Are we ready to launch?” On Day 0 your score was about 5. Today every check from all 20 days runs at once.
- **Final check:** npm run check runs every day’s checks and gives the final launch-readiness score.
- **Live round:** a mentor plants one fresh problem (a variant of any day’s bug) in a copy of your app. You have 30 minutes, AI help allowed.
- **5-minute demo:** your architecture, your three best fixes, and one postmortem.
- **What next:** apply the production-readiness checklist to an app you built before this course.


Learner prompt:
```
Act as a senior reviewer. Audit this app for production readiness using this checklist: <paste the course checklist>. For each item, say pass, fail or unsure, with the file and line as evidence. Don’t fix anything yet. Rank the failures by risk to users and to the business.
```
Lab steps:
- Run the full check and record your final score.
- Fix the mentor’s planted problem live.
- Run the checklist prompt on one of your own earlier projects and list what you would fix first.

**Check passes when:** Final score, live fix passes its check, demo and checklist scored by a mentor.

Review questions (yes/no, shown in the day page):
- Did the AI change any code during the audit? (should be No: audit first)
- Does every failed item have a file and line as evidence?
- Are the failures ranked by risk?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## How the capstone is scored

| Area scored | Points |
|---|---|
| Final launch-readiness score | 40 |
| Live fix of the planted problem | 25 |
| 5-minute demo | 20 |
| Production-readiness checklist on your own project | 15 |

Pass mark: 70 out of 100, with no critical errors such as a secret in the client bundle or an open IDOR.

## What to bring

- **Final check:** run `npm run check` on your fork and keep the output. Do it before the live round: it can take about half an hour, and `npm run mocks` and `npm run dev` must both be running. The score covers every automatic item from Days 1–20. MANUAL and BONUS items are not in the score: your mentor asks about them in the demo. Your score history is in `.vibekart/score-history.json`.
- **Live round:** your mentor gives you a copy of your app with one new problem planted (a variant of a bug from an earlier day) and the command that checks it. You have 30 minutes, AI help allowed. Use the habits from the course: reproduce it, read the diff, fix it, run the check.
- **5-minute demo:** your architecture, your three best fixes, and one postmortem (your `POSTMORTEM.md` from Day 20 is fine).
- **Checklist:** run the learner prompt above on an app you built before this course, using [CHECKLIST.md](../../CHECKLIST.md). Bring the list of what you would fix first.

## Stuck?

**Hint:** Before the live round, run `npm run check` and read every ✘ from the bottom up: later days often depend on earlier fixes. Each failing line names its day's doc. In the live round, start by finding what changed (`git diff`), not by reading the whole app.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
