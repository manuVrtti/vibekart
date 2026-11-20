# Day 0 · Start here: the 21-day map and your VibeKart (Production readiness)

_Start Here (Day 0)_

Check command: `npm run check` (full suite, gives the hardening score)

_Why an app that works is not an app that is ready, and setting up the app you will harden for 21 days._

Hook: The “Who’s gonna tell vibe coders about…” list scrolls past: 180 things. Then: “Aaj se, hum batayenge. Ek din, ek problem, tumhare apne app pe.”
- **AI made building easy.** Running an app for real users (keeping it safe, fast and recoverable) is the part it skips.
- **Three things kill vibe-coded apps:** leaks (keys, user data), loss (no backups) and bills (no limits).
- **The 10-minute basics (for beginners):** browser vs server, what a database and an API are, what environment variables are, what “deploy” means, and what Git does. Every later day builds on these words.
- **Meet VibeKart:** a small shop with login, orders, uploads, payments and an AI assistant. It looks finished. It is not.
- **How a day works:** watch the concept, give the AI an engineer’s prompt, review what it changed, then run the check.

| Topic | What it does | Take care of |
|---|---|---|
| Connecting to a database | Your server talks to Postgres using a connection string. | Keep it in an environment variable, use the pooled connection string on Vercel, and keep SSL on. |
| Deploying | Puts your app on a live URL that real users can open. | Set environment variables in the host’s settings, not in code. Run database changes (migrations) before the new code goes live. Check the live site after every deploy. |

Learner prompt:
```
Explain this codebase to me before we change anything. List every page, every API route, every database table and every outside service it talks to. For each piece of code, tell me whether it runs in the browser or on the server. Don’t change any files.
```
Lab steps:
- Fork VibeKart, deploy it on free tiers (Vercel + Neon), and open it in the browser.
- Run npm run check for the first time and see the wall of red. This is your starting hardening score.
- Write down three things in an app you have built before that you are not sure about. You will tick them off.

**Check passes when:** Baseline score recorded. Most learners start near 5/100.

---

## Your setup

Follow [SETUP.md](../../SETUP.md) step by step: free accounts, fork, `.env.local`, Neon database, Vercel deploy, first check.

## What the check expects

- `npm run dev` and `npm run mocks` are both running (two terminals).
- `npm run check` runs every day's checks, prints your **hardening score** and saves it to `.vibekart/score-history.json`. The first saved score is your baseline.

## Stuck?

**Hint:** Most Day 0 problems are the database connection. Open `.env.local` and check that `DATABASE_URL` and `DIRECT_URL` are the strings Neon shows you (they start with `postgresql://` and end with `?sslmode=require`). Then run `npm run db:migrate` and `npm run db:seed` again.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
