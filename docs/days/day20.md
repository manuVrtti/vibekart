# Day 20 · Watch it, fix it when it breaks (Monitoring & incident response)

_Module 7 · Ship & Operate (Days 19–20)_

Check command: `npm run check:day20` (covers Part A and Part B)

You can do Part A and Part B in two sittings. After Part A, the Part B items are still red. That is expected.

_Logs, errors, dashboards and alerts, then what to do on the day it goes down anyway._

## Part A · See problems before users tweet
Hook: Checkout has been failing for six hours. You find out from a tweet. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Logging | Records of what the app did. | Log events and errors with context, never secrets. |
| Structured logging | Logs written as JSON fields. | Put a request ID on every line. |
| Error tracking | Collects crashes with stack traces (such as Sentry). | Alert on new errors. |
| Monitoring | Dashboards of the key numbers. | Watch error rate, p95 latency and traffic. |
| Alerting | Tells you when the numbers go wrong. | Few alerts, each one needing action. Too many get ignored. |
| Distributed tracing (awareness) | Follows one request across services. | OpenTelemetry; useful once you have queues and AI calls. |

Learner prompt:
```
Replace console.log with a structured JSON logger that adds a request ID, route, user ID (not email) and duration to every line and redacts secrets. Add <Sentry> for error tracking on frontend and backend. Suggest a dashboard with error rate, p95 latency and traffic, plus two alerts: error rate over 2% for 5 minutes, and p95 over 1.5 seconds.

Give background jobs a request ID too.
Show me 5 sample log lines.

To match our app:
- Every line sent to the log tool must be one JSON object with a requestId.
```

Replace `<Sentry>` with `Sentry`.

Lab steps:
- Break it: the check script causes three hidden failures in your staging app.
- Fix it: use the prompt, then find all three failures using only your own logs and dashboards.

## Part B · When it goes down anyway
Hook: 20 October 2025: a problem in one AWS region took down apps around the world for hours. Afterwards AWS published a detailed account of what went wrong.

| Topic | What it does | Take care of |
|---|---|---|
| Uptime monitoring | An outside service checks your app every minute. | Monitor the critical flows, not just the home page. |
| Health checks | Endpoints that say whether the app is alive and ready. | Readiness checks the database; liveness stays simple. |
| SLAs and SLOs | Promises to customers and internal targets. | Pick realistic targets, such as 99.5%. |
| Status page | Tells users what is going on. | Update it fast, in plain words. |
| Postmortems | A blameless write-up after an incident. | Timeline, root cause, and actions with owners. |

Learner prompt:
```
Add /healthz (liveness, no dependencies) and /readyz (checks the database and queue with a 2-second timeout). Draft an SLO document for availability and checkout latency with realistic targets for a small startup. Then, from this incident timeline <paste>, write a blameless postmortem: summary, impact, timeline, root cause, what went well, and action items with owners.

Show me /readyz answering 503 when the database is off.

To match our app:
- When the database is off, /readyz answers 503 within 3 seconds and /healthz still answers 200.
- Save the postmortem as POSTMORTEM.md in the project folder with these headings: Summary, Impact, Timeline, Root cause, What went well and Action items. Put the action items in a table: Action, Owner, Due.
```

Use it in two parts: health checks and the SLO first, then the postmortem after the drill. Replace `<paste>` with your own real timeline.

Lab steps:
- Break it: game day: the check script takes your staging database offline for 10 minutes.
- Fix it: set up an uptime monitor and status page before it starts; update the status page during it; write the postmortem after.

Lab check:
- Check it: npm run check:day20 (checks both parts).

**Check passes when:** Your alert fires within 5 minutes of each failure, logs are JSON with request IDs, you name what broke. Readiness fails during the outage, your alert arrives, status page updated within 10 minutes, postmortem complete.

Review questions (yes/no, shown in the day page):
- Are logs written as JSON with a request ID?
- Are secrets and emails kept out of the logs?
- Does /readyz check the database?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 21 · Launch day: the final audit (Production-readiness audit)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Three hidden failures in your app (10 minutes) | `npm run attack:day20-hidden-failures` |
| See what they were, after you've named them | `npm run attack:day20-hidden-failures -- --reveal` |
| Game day: the database goes offline for 10 minutes | `npm run attack:day20-db-outage` |

The hidden-failures script also sends a little traffic as test shoppers, so the failures show up in your logs. Your app's log lines go to the fake log tool, which writes them to `logs/collector.log`.

The game day script starts a production copy on port 3300 whose database connection goes through a small local proxy, then cuts the proxy. That copy runs on your laptop, so an outside uptime monitor can't see it. Set up two monitors before you start:

1. **The real one:** your live site's `/readyz`. Deploy your health checks first.
2. **An alert test:** a wrong link on purpose, such as `/readyz-test` on your live site. It should alert you within a few minutes. Write down when the alert arrives, then delete this monitor.

During the drill, watch `/healthz` and `/readyz` in the script's window and use its times for your status page and postmortem.

## What the check expects

- **Part A · Alert within 5 minutes:** MANUAL.
- **Part A · JSON logs:** the check makes 5 requests (a product list, a product, a bad order id, `/api/auth/me` and a failed login). Every line the log tool receives in that time must be JSON with a `requestId`.
- **Part A · Name the three failures:** MANUAL. Answer before you run `--reveal`.
- **Part B · Health checks:** on its own copy (port 3300), `/healthz` and `/readyz` answer 200; after the database connection is cut, `/readyz` answers 503 within 3 seconds and `/healthz` still answers 200.
- **Part B · Uptime alert and status page:** MANUAL.
- **Part B · POSTMORTEM.md:** has Summary, Impact, Timeline, Root cause, What went well and Action items, with no `<placeholders>`, and at least one action item with an owner (the second column of the table).

## Stuck?

**Hint:** Everything already goes through `log()` in `src/lib/logger.ts`: make it write one JSON object per line. Make a request ID in `src/proxy.ts` (or reuse `x-request-id`), pass it on as a header, and log the request there. Lines from background jobs need an ID too. For `/readyz`, race `SELECT 1` against a 2-second timer.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
