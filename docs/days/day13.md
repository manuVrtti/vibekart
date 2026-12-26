# Day 13 · Work in the background (Queues & cron jobs)

_Module 4 · APIs, Background Work & Money (Days 12–14)_

Check command: `npm run check:day13`

_Respond fast, do slow work later, and survive the services you depend on failing._

Hook: Place Order: the server sends the email, makes the invoice, notifies the seller, then answers. 12 seconds. The email provider is down, so the order fails. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Background jobs | Slow work done after you respond. | Respond fast; queue emails, invoices and notifications. |
| Message queues | A list of jobs that workers pick up. | Every job must be safe to run twice. |
| Timeouts | Stop waiting on a slow service. | Set one on every outside call. |
| Retries with exponential backoff | Try again, waiting longer each time. | Add random jitter and cap the number of retries. |
| Dead letter queues | Where jobs go after failing too often. | Alert on it; someone has to look. |
| Circuit breakers and fallbacks | Stop calling a failing service for a while. | Have a fallback answer ready. |
| Cron jobs | Scheduled tasks. | Stop two runs from overlapping, and log every run. |

Learner prompt:
```
Place Order currently sends the email, creates the invoice and notifies the seller before it responds. Move those three steps to background jobs using <a Postgres-based queue or your host’s queue>. Give every outside call a 5-second timeout, retries with exponential backoff and jitter (max 5), and a dead letter queue with an alert. Make each job safe to run twice. The order must respond in under 1 second even when email is down.

Add a lock so the daily digest can never run twice at once.
Show me the diff file by file.

To match our app:
- Show failed jobs to admins at GET /api/admin/dead-letters, with the email address or order number.
```

Replace the `<...>` part with `a Postgres-based queue`. Your Neon database is enough.

Lab steps:
- Break it: switch off the fake email service and time an order; send a job that always fails; watch the cron run overlap.
- Fix it: use the prompt, then add a lock to the cron job.
- Check it: npm run check:day13.

**Check passes when:** Orders respond in under 1 second with email down, email arrives after it recovers, failing job lands in the dead letter queue.

Review questions (yes/no, shown in the day page):
- Does Place Order respond before the email is sent?
- Does every outside call have a timeout?
- Is there a lock so the cron job can’t run twice at once?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 14 · Webhooks and money (Webhooks & payments)

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Switch off the fake email service and time an order | `npm run attack:day13-email-down` |
| Send a job that always fails | `npm run attack:day13-always-fail-job` |
| Watch the cron run overlap | `npm run attack:day13-cron-overlap` |

You can also switch the email service off and on by hand in the mock console: http://localhost:4000/console. The fake email service rejects every message sent to an address that starts with `always-fail@`.

## What the check expects

- **Fast orders:** with the email service off, `POST /api/orders` answers in under 1 second.
- **Email after recovery:** when the email service comes back, the confirmation email for that order (subject containing `#<order id>`) reaches the inbox within 90 seconds. Your worker must keep retrying.
- **Dead letters:** a new customer `always-fail@...` places an order. Within 90 seconds, `GET /api/admin/dead-letters` (as admin) must list the failed job: its JSON must contain the email address or the order id.

The check runs your worker the way you run it: keep it running while you check (for example inside the dev server, or `npm run worker` in another terminal).

The repo has no `npm run worker` command yet. If your AI builds a separate worker, ask it for the exact command that starts it.

**Not in the check: the cron lock.** Run `npm run attack:day13-cron-overlap` again after your fix. The admin should get one digest email, not three.

## Stuck?

**Hint:** A `jobs` table (type, payload, attempts, run_after, status) is enough. The worker picks jobs with `SELECT ... FOR UPDATE SKIP LOCKED`, waits `2^attempts` seconds plus jitter between tries, and after 5 failures sets status `dead`. For the cron lock, use `pg_try_advisory_lock` and skip the run if you don't get it.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
