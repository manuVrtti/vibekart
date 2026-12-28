# Day 0 · Your first day at VibeKart (Production readiness)

_Start Here (Day 0)_

Check command: `npm run check:day0` (setup check: app runs and database connected), then `npm run check` for the baseline score

_You join VibeKart as its first engineer. Set up the app, learn the basic words by seeing them, and get your first green tick._

Hook: You’ve just joined VibeKart as its first engineer. The founder wants to launch in 21 days. The app works in a demo, but the “Who’s gonna tell vibe coders about…” list has 180 things on it. “Aaj se, ek din, ek problem, tumhare apne app pe.”
- **Your job for 21 days:** make VibeKart ready for real users. Every day fixes one kind of problem, and your launch-readiness score climbs until launch day (Day 21).
- **Three things kill vibe-coded apps:** leaks (keys, user data), loss (no backups) and bills (no limits).
- **Basics, by seeing them:** browser vs server, database, API, JSON, environment variables and Git. You’ll see each one for real in today’s lab, not just hear the word.
- **Your tools, your choice:** work on your own laptop in any code editor with any AI. Paid picks: Claude Code or Codex. Free picks: Google Antigravity, or VS Code with GitHub Copilot Free. No editor AI, or out of free quota? Paste the file and the day’s prompt into any chat AI and copy the answer back.
- **How a day works:** watch the video, give your AI the day’s prompt, answer three review questions about what it changed, then run the check.

| Topic | What it does | Take care of |
|---|---|---|
| Connecting to a database | Your server talks to Postgres using a connection string. | Keep it in an environment variable, use the pooled connection string on Vercel, and keep SSL on. |

Learner prompt:
```
Explain this codebase to me before we change anything. List every page, every API route, every database table and every outside service it talks to. For each piece of code, tell me whether it runs in the browser or on the server. Don’t change any files.
```
Lab steps:
- Set up: install Node.js and Git, fork VibeKart on GitHub, open it in your editor and start it on your laptop.
- Connect: create a free Neon database and paste its URL into .env yourself (never into the code or a chat).
- First green: run npm run check:day0. The health check turns green once the database is connected.
- Basics tour: open DevTools → Network, add an item to the cart, and read the request and the JSON reply.
- Baseline: run npm run check to see your starting launch-readiness score. Most learners start near 5/100.

**Check passes when:** VibeKart runs on your laptop, the health page shows the database connected, and your starting score is recorded.

Review questions (yes/no, shown in the day page):
- Does VibeKart open on localhost:3000?
- Does the health page say “database: connected”?
- Is your database URL only in .env, not in the code or a chat?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 1 · Your code is not private (Secrets & environment variables)

---

## Your setup

Follow [SETUP.md](../../SETUP.md) steps 1 to 9: Node.js and Git, free accounts, fork, `.env.local`, Neon database, first green tick, starting score. You put the app online tomorrow, on Day 1.

In VibeKart, the `.env` file is called `.env.local`. Git ignores it, so your database URL stays on your laptop.

## Folder tour

Open the `vibekart` folder in your editor. You only need these for now:

| Folder or file | What it is |
|---|---|
| `src/app` | The pages users see |
| `src/app/api` | The server's work |
| `prisma` | The database design |
| `docs/days` | One page per day, with that day's task |
| `checks` | The tests that turn red to green |
| `.env.local` | Your private settings. Never send this file to anyone, or paste it into an AI chat |

Then give your AI the learner prompt above. It explains the whole project without changing any file.

## What the check expects

- `npm run check:day0` needs `npm run dev` running. It opens http://localhost:3000/health and looks for **database: connected**, then opens the home page.
- `npm run check` needs `npm run dev` and `npm run mocks` running (two terminals). It takes 5 to 10 minutes, runs every day's checks, prints your **launch-readiness score** and saves it to `.vibekart/score-history.json`. The first saved score is your baseline. Day 0's own check is not part of the score.

## Stuck?

**Hint:** Most Day 0 problems are the database connection. Open `.env.local` and check that `DATABASE_URL` and `DIRECT_URL` are the strings Neon shows you (they start with `postgresql://` and end with `?sslmode=require`), then restart `npm run dev`. If the health page is fine but the home page isn't, run `npm run db:migrate` and `npm run db:seed` again.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
