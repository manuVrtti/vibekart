# VibeKart

VibeKart is the practice app for Klymb's cohort **Vibe Coder to Engineer in 21 Days**.

It's a small online shop built the way AI tools usually build apps. It has login, products, search, a cart, Razorpay checkout, orders, invoices, file uploads, a seller dashboard, an admin panel, a partner API, webhooks, order emails, a daily cron job and an AI shopping assistant.

It works in a demo. **It is not ready for real users.** Each day of the course you find and fix one kind of problem hidden in it.

> ⚠️ VibeKart is deliberately insecure. Never use it as a real shop and never put real customer data, real cards or real API keys in it.

## Quick start

⭐ **Star this repo** (top right on GitHub) so you can find it again and get updates, then click **Fork** to get your own copy. You do all your work in your fork.

You need **Node.js 22** (22.12 or newer) and **Git**. Nothing else gets installed on your computer. The full Day 0 guide is in [SETUP.md](SETUP.md).

```
npm install
cp .env.example .env.local      # then fill in your Neon database URLs (see SETUP.md)
npm run db:migrate
npm run db:seed
npm run mocks                   # terminal 1: fake email, AI, Razorpay and log services
npm run dev                     # terminal 2: the app on http://localhost:3000
npm run check                   # terminal 3: your hardening score
```

Test accounts (all fake): `usera@vibekart.test` / `UserA@123`, `userb@vibekart.test` / `UserB@123`, `seller@vibekart.test` / `Seller@123`, `admin@vibekart.test` / `Admin@123`.

## How a day works

1. **Watch** the day's concept video.
2. **Break it:** run the day's attack script (`npm run attack:dayNN-...`) or follow the steps in `docs/days/dayNN.md`, and see the problem for yourself.
3. **Prompt like an engineer:** give your AI tool the day's prompt (all of them are in [PROMPTS.md](PROMPTS.md)), adapted to your code.
4. **Review** what the AI changed against the day's "Take care of" column. Don't accept a diff you haven't read.
5. **Check it:** `npm run check:dayN`. Red turns green.

`npm run check` runs every day's checks and prints your **hardening score** out of 100. A fresh copy scores about 5. Each run is saved to `.vibekart/score-history.json`.

## Safety rule

**Only test apps you own.** The checks and attack scripts only run against `localhost` or your own `DEPLOY_URL`, and they refuse anything else. Running attack scripts against someone else's app is illegal.

## What's where

| Folder / file | What it is |
|---|---|
| `src/app` | Pages and API routes (Next.js App Router) |
| `src/lib` | Helpers: database, login, email, payments, AI, storage, logging |
| `prisma/` | Database schema, migrations and the seed script (fake data) |
| `mocks/` | Fake providers on port 4000: email/SMS, AI, Razorpay, log tool, an "internal" server |
| `checks/` | The day checks (`npm run check:dayN`) and the hardening score |
| `attacks/` | "Break it" scripts, one per lab step |
| `patches/` | The "AI patch" for Day 2 |
| `docs/days/` | One page per day: hook, topics, prompt, lab steps, check, hints |
| `docs/templates/` | Templates for SPEC, DEBT, RUNBOOK, ROLLBACK, POSTMORTEM and SLO documents |
| `scripts/` | `npm run load` (load test, Days 9 and 18) and `npm run two-servers` (two copies behind a load balancer, Day 18) |
| `load-results/` | Your saved load tests. Commit them: the Day 18 check reads the newest one |
| `.github/workflows/checks.yml` | CI: the `test` job runs `npm test` (make it required on Day 19); `hardening-score` shows your score |
| `PROMPTS.md` | Every prompt from the course |
| `CHECKLIST.md` | The production-readiness checklist for Day 21, and for your own projects |
