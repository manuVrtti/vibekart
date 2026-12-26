# Day 3 · Debug like an engineer (Debugging)

_Module 1 · Foundations (Days 1–3)_

Check command: `npm run check:day3`

_Reading errors and docs, finding bugs yourself, and giving AI agents work they can actually do._

Hook: “Cannot read properties of undefined (reading ‘map’)”. You paste it into the AI 11 times. Every fix creates a new error.

| Topic | What it does | Take care of |
|---|---|---|
| Reading error messages | The message, file, line and stack trace tell you where it broke. | Read it top down before you paste it anywhere. |
| Reading documentation | The official docs for the version you actually use. | AI often writes code for an older version of a library. |
| Debugging | Reproduce, isolate, fix, confirm. | After two failed AI fixes, stop and find the line yourself. |
| Async / await | Waits for slow work such as database calls. | A missing await turns your data into undefined. |
| Writing specs for AI agents | A goal, constraints and an acceptance test for a task. | “Fix it” is not a spec. |
| Context windows | How much the AI can keep in mind at once. | In long chats early rules fade. Start a fresh chat with a short summary. |
| Technical debt | Shortcuts you will pay for later. | Keep a DEBT.md list so it doesn’t grow silently. |

Learner prompt:
```
Here is the full error and stack trace: <paste>. Don’t write a fix yet. First explain in plain words what the error means, which file and line it points to, and the two most likely causes. Then tell me what to log or check to confirm which cause it is.
```
Lab steps:
- Break it: three planted bugs: a missing await in the order total, a call written for an old library version, and an error that is silently swallowed.
- Fix it: find each one from the stack trace and debugger; write SPEC.md for the next feature; log three items in DEBT.md.
- Check it: npm run check:day3.

**Check passes when:** Order totals correct, bad input returns an error instead of success, SPEC.md has goal, constraints and acceptance tests.

Review questions (yes/no, shown in the day page):
- Did the AI explain the cause before changing any code?
- Did the fix touch only a few files?
- Repeat the steps that caused the bug. Does the error still appear? (should be No)
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 4 · Logins attackers love (Authentication & social login)

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## What the check expects

- The checker account's cart (2 × BassBuds ₹1,499 + 1 × Chai Master Kettle ₹899 = ₹3,897) gives saved totals of ₹3,897 (no coupon), ₹3,507.30 (`WELCOME10`) and ₹3,797 (`FLAT100`).
- `POST /api/orders` with `{ "addressId": "abc" }` and `POST /api/addresses` with a bad pincode both get **400** (or 422), not 500 and not `{ "ok": true }`.
- `SPEC.md` in the project folder (copy `docs/templates/SPEC.md`) with sections for **Goal**, **Constraints** and **Acceptance tests**, filled in for your next feature.

`DEBT.md` (template in `docs/templates/DEBT.md`) is part of the lab, but the check doesn't look at it.

## Stuck?

**Hint:** Run `npm run attack:day03-reproduce-bugs` and watch the `npm run dev` terminal. Read the error top-down: the message, then the first line that points into *your* code (`src/...`). For the wrong total there is no error at all; look for a database call that never runs because nothing waits for it.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
