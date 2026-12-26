# Day 0 setup

About 30 minutes. At the end you will have VibeKart running on your laptop, your first green check, and your starting launch-readiness score.

Everything here is free. You only install **Node.js** and **Git**.

## 1. Install Node.js and Git

- **Node.js 22 LTS** (22.12 or newer) from https://nodejs.org. Check it in a terminal: `node -v`
- **Git** from https://git-scm.com. Check it: `git --version`

On Windows, use PowerShell or Git Bash. The commands below are the same in both, except `cp`: in PowerShell, `cp` also works, so you can type it exactly as shown.

## 2. Create free accounts

- **GitHub** (https://github.com): your code lives here.
- **Neon** (https://neon.tech): your Postgres database.

You create a Vercel account on Day 1, when you put the app online.

Razorpay isn't needed. VibeKart comes with a fake Razorpay. If you want to try the real test-mode checkout later, see "Real Razorpay test mode" at the end.

## 3. Fork and clone

1. On the VibeKart GitHub page, click ⭐ **Star** (top right). It keeps the course repo one click away and shows you when it gets updated.
2. Click **Fork**. You now have your own copy, with the full git history (Days 1 and 2 need it). Use Fork, not "Use this template".
3. In **your** fork, open the **Actions** tab and click **"I understand my workflows, go ahead and enable them"**. GitHub turns Actions off in new forks; Day 19 needs them on.
4. Clone **your** fork and install:

```
git clone https://github.com/<your-username>/vibekart.git
cd vibekart
npm install
```

Some checks (Days 11, 17 and 19) use a headless browser. Download it once:

```
npx playwright install chromium
```

## 4. Create the database (Neon)

1. In Neon, create a project. For **Region**, pick **AWS Asia Pacific (Singapore)**, the closest to India.
2. Open **Dashboard → Connect**. Turn **Connection pooling off** and copy the connection string. This is your **direct** string.
3. Turn **Connection pooling on** and copy the string again (its host contains `-pooler`). Keep this **pooled** string for Vercel on Day 1.

## 5. Your settings file

```
cp .env.example .env.local
```

Open `.env.local` and fill in:

| Setting | Value |
|---|---|
| `DATABASE_URL` | the **direct** string from step 4.2 |
| `DIRECT_URL` | the same **direct** string |
| `AUTH_SECRET` | a long random string. Make one with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CRON_SECRET` | another random string (same command) |

Leave `STAGING_DATABASE_URL` and `RESTORED_DATABASE_URL` empty. You fill them in on Day 11.

This is the ".env" file the videos talk about. In VibeKart its name is `.env.local`: it stays on your computer and Git ignores it. Type the database URL in yourself. Never put it in the code or paste it into a chat.

## 6. Fill the database and start the app

```
npm run db:migrate
npm run db:seed
```

The seed adds 50,000 fake products, so it takes a minute or two. Then open **two terminals** in the project folder:

```
npm run mocks
```

```
npm run dev
```

Open http://localhost:3000 and log in as `usera@vibekart.test` / `UserA@123`. Add something to the cart and check out with the coupon `WELCOME10`. The mock console at http://localhost:4000/console shows the emails VibeKart "sent".

## 7. Your first green tick

Keep `npm run dev` running. In another terminal:

```
npm run check:day0
```

It opens http://localhost:3000/health and looks for **database: connected**. Open that page yourself too.

## 8. Basics tour

Log in, open DevTools (F12) → **Network**, and add an item to the cart. Click the `cart` request: you can read what the browser sent and the JSON the server answered.

## 9. Your starting score

Keep `npm run mocks` and `npm run dev` running, and in a third terminal:

```
npm run check
```

It takes 5 to 10 minutes. You will see a wall of red. That's expected. The number at the bottom is your **starting launch-readiness score**, usually around 5/100. It's saved in `.vibekart/score-history.json`.

Day 0 is done. The next section is for Day 1.

---

## Day 1: deploy to Vercel

Do this on Day 1, after you have moved the secrets to the server. Create a free **Vercel** account (https://vercel.com): sign up with your GitHub account.

1. Give the live site its own database, so a lab on your laptop can never touch it. In Neon, go to **Branches → New branch**, name it `live`, and choose your main branch as the parent (Neon may call it `main` or `production`). It starts as a copy, with the tables and the fake data.
2. In Vercel, click **Add New → Project** and import your `vibekart` fork (push your Day 1 changes first).
3. Before you click Deploy, open **Environment Variables** and add:
   - `DATABASE_URL`: the **pooled** string of the `live` branch (serverless apps need pooling)
   - `DIRECT_URL`: the **direct** string of the `live` branch
   - `AUTH_SECRET` and `CRON_SECRET`: **new** random values, different from your laptop's
   - `APP_URL`: leave it for now; set it to your live URL after the first deploy
4. Click **Deploy**. The `live` branch already has its tables, because it is a copy of the database you set up on Day 0.
5. Open the live URL and check that the home page and a product page load. **Check the live site after every deploy.**
6. Copy the live URL into `.env.local` as `DEPLOY_URL=https://<your-app>.vercel.app`. The Day 1 check opens it.

The live site has no mock services: they run only on your laptop. On the live site you can browse, search and log in. Checkout, emails, the assistant and Google/GitHub login work on your laptop (`npm run dev` + `npm run mocks`). That's expected. (The optional Day 4 bonus connects real Google login, which also works live.) Show those parts from your laptop in your demo.

**When a later day adds a migration**, run it on the `live` branch too, **before** you deploy the new code. `npm run db:migrate` uses `DIRECT_URL`, and a value you set in the terminal wins over `.env.local`:

Git Bash, Mac or Linux:

```
DIRECT_URL="<live direct string>" npm run db:migrate
```

PowerShell:

```
$env:DIRECT_URL="<live direct string>"
npm run db:migrate
Remove-Item Env:DIRECT_URL
```

If a day also changes existing rows with a script (Day 8 encrypts the PAN numbers), run that script for the `live` branch as well, with the live site's own key.

**Don't share the live link yet.** The site still has the course's planted problems, and its test passwords, including the admin's, are in the public README. Before you put the link in your portfolio, finish the course, then run this in Neon's SQL editor **on the `live` branch only**. It gives every test account a random password nobody knows:

```
UPDATE users SET password_hash = md5(random()::text) WHERE email LIKE '%@vibekart.test';
```

---

### Real Razorpay test mode (optional)

1. Create a Razorpay account, switch the dashboard to **Test mode** and create API keys.
2. In `.env.local`, set `NEXT_PUBLIC_PAYMENTS_MODE=razorpay-test`, `RAZORPAY_API_BASE=https://api.razorpay.com`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `NEXT_PUBLIC_RAZORPAY_KEY_ID`.
3. Pay with Razorpay's test cards. No real money moves.

Switch back to `mock` before you run the checks: they use the fake Razorpay so every learner gets the same result.

### Troubleshooting

- **`npm install` complains about the Node version:** install Node 22.12 or newer.
- **"Can't reach database server":** check the strings in `.env.local`, including `?sslmode=require` at the end. Neon pauses idle databases, so the first request can take a few seconds.
- **The check says the app or mocks are not running:** start `npm run dev` and `npm run mocks` in their own terminals and leave them open.
