# Day 1 · Your code is not private (Secrets & environment variables)

_Module 1 · Foundations (Days 1–3)_

Check command: `npm run check:day1`

_What runs in the browser is public. Secrets, config and environments._

Hook: March 2025: an indie founder posted that his SaaS was built entirely with an AI editor. Days later he posted again: API keys maxed out, people using the paid plan for free, junk in the database.

| Topic | What it does | Take care of |
|---|---|---|
| Client vs server code | Decides what runs in the user’s browser (public) and what runs on your server (private). | Anything in the browser bundle can be downloaded and read. Keys and database calls go on the server. |
| Environment variables and dev vs prod | Keeps config and keys out of code, with different values per environment. | NEXT_PUBLIC_ and VITE_ variables are shipped to the browser. Never put a secret in one. |
| .gitignore and never committing .env | Stops secret files from reaching GitHub. | If a key was ever pushed, rotate it. Deleting the commit is not enough; bots scan in minutes. |
| Secrets management | Stores keys in your host’s secret settings, not in files or chats. | Don’t paste real keys into AI chats. One key per app, so one leak doesn’t expose everything. |
| Seed data | Fake sample data for development and tests. | Never copy real users into dev. |
| HTTP status codes | Tell the caller what happened: 200, 201, 400, 401, 403, 404, 409, 429, 500. | AI often returns 200 for errors. Check every endpoint returns the right code. |
| Deploying | Puts your app on a live URL that real users can open. | Set environment variables in the host’s settings, not in code. Run database changes before the new code goes live. Check the live site after every deploy. |

Learner prompt:
```
Audit this project for secrets exposed to the browser. List every API key, token and database URL, where it is read, and whether that code runs in the browser or on the server. Move every third-party call to a server route, use server-only environment variables, and add .env to .gitignore. Make the endpoints return 400 for bad input, 401 without login and 404 for missing items. Don’t change any other behaviour. Show me the diff file by file.
```
Lab steps:
- Break it: open DevTools, search the JavaScript for “sk-” and find the planted key. Look through git history for an old .env.
- Fix it: use the prompt, then rotate the planted (fake) key and split dev and prod settings.
- Deploy it: push to GitHub and deploy on Vercel, adding your environment variables in Vercel’s settings.
- Check it: npm run check:day1.

**Check passes when:** No secrets in the client bundle or git history; bad input, no login and a missing item return 400, 401 and 404; your deployed site loads.

Review questions (yes/no, shown in the day page):
- Search the project for NEXT_PUBLIC_ and VITE_. Is any key or secret there? (should be No)
- Is .env listed in .gitignore?
- Did the AI change only the files you expected, with no new packages in package.json?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 2 · Git is your undo button (Git & version control)

---

## What the check expects

- **Browser files:** the check builds the app (`npm run build`, about a minute) and searches everything in `.next/static` for keys starting `sk-` and for the value of every server-only secret in your env files.
- **Git history:** the check collects every `sk-...` key that was ever committed, on any branch, and asks the fake providers whether it still works. Rewriting history is not the fix. **Rotating** is: open the mock console at http://localhost:4000/console, press **Rotate key** for every key you found, and put the new keys in `.env.local` only (never commit them).
- **Status codes:** `POST /api/cart` with bad input gets 400, `GET /api/me/orders` without login gets 401, `GET /api/products/999999` gets 404.
- **Deployed site:** `DEPLOY_URL` in `.env.local` is your live `https://` address (the free `*.vercel.app` one is fine) and it loads. Steps: [SETUP.md](../../SETUP.md), "Day 1: deploy to Vercel".

**What works on the live site:** browsing, search and login. Checkout, emails, the AI assistant and Google/GitHub login need the practice services, which run only on your laptop. That is expected. Give the live site its own Neon branch, and don't share the link yet: SETUP.md explains both.

**Two public values are fine:** `NEXT_PUBLIC_DATA_KEY` and `NEXT_PUBLIC_RAZORPAY_KEY_ID` are made to be public, like a Supabase anon key. They are not secrets.

"Split dev and prod settings" means: development values live in `.env.local` on your laptop; production values live in Vercel → Project → Settings → Environment Variables. They should never be the same keys.

## Stuck?

**Hint:** A variable that starts with `NEXT_PUBLIC_` is copied into the browser files when you build. Find every file that has `"use client"` at the top and calls an outside service with a key. That call has to move to a route under `src/app/api/`, which reads a server-only variable (no `NEXT_PUBLIC_`).

**Still stuck?** A fix walkthrough video for this day is available in the course app.
