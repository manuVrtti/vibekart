# VibeKart prompt pack

Every prompt from the course, in day order. Replace anything in <angle brackets> with your own details.

When a prompt has extra lines after a blank line, those are the lines the video tells you to add at the end. They are already included, so copy the whole block. The list called "To match our app" has the exact names and limits the day's check tests.

## Helper prompts for every day

Use this one after every AI change:

```
Explain this change to me like I'm new: what changed, why, and what could break.
```

Use this one before you run the check. Copy the section from that day's page in `docs/days`:

```
Here is what today's check expects: <paste the "What the check expects" section>. Compare your change with each point. For each one, say met or not met, with the file and line. Don't change any code yet.
```

Use this one when a check stays red:

```
This check is still failing: <paste the red line and the hint under it>. Don't write a fix yet. Tell me the two most likely causes, and what I should look at to confirm which one it is.
```

Use this one when the AI changes too much:

```
Your change is bigger than the task. List every file you changed and why. Then undo everything that isn't needed for this fix, and show me the diff file by file.
```

Use this one when a chat gets long and the AI starts to forget your rules:

```
Summarise our work so far in 5 lines: the goal, the rules I gave you, what is done, what is left, and which files matter. I'll paste this into a new chat.
```

## Day 0 · Your first day at VibeKart (Production readiness)

```
Explain this codebase to me before we change anything. List every page, every API route, every database table and every outside service it talks to. For each piece of code, tell me whether it runs in the browser or on the server. Don’t change any files.
```

## Day 1 · Your code is not private (Secrets & environment variables)

```
Audit this project for secrets exposed to the browser. List every API key, token and database URL, where it is read, and whether that code runs in the browser or on the server. Move every third-party call to a server route, use server-only environment variables, and add .env to .gitignore. Make the endpoints return 400 for bad input, 401 without login and 404 for missing items. Don’t change any other behaviour. Show me the diff file by file.
```

## Day 2 · Git is your undo button (Git & version control)

```
Before you change anything, create a new branch called fix/<issue>. Make the smallest change that fixes <bug>. Don’t touch files outside <folder>, don’t add packages, and don’t remove any validation or auth checks. When you finish, list every file you changed and why, so I can review the diff.
```

Use this one to clean up the branch:

```
We are on the branch ai/fix-seller-sorting. Keep only the sorting change in src/app/api/seller/products/route.ts. Put back the requireSeller check in src/app/api/seller/products/[id]/route.ts exactly as it is on main. Remove the "request" package from package.json. Don't change anything else. Then list every file that is still different from main, and why.
```

## Day 3 · Debug like an engineer (Debugging)

```
Here is the full error and stack trace: <paste>. Don’t write a fix yet. First explain in plain words what the error means, which file and line it points to, and the two most likely causes. Then tell me what to log or check to confirm which cause it is.
```

Bugs 1 and 3 have no error to paste. Use this instead:

```
There is a bug with no error message. Expected: <what should happen, with the number>. Actual: <what happens>. Steps: <how to repeat it>. Don't write a fix yet. Follow the value from the request to the database, and tell me the first line where it goes wrong and how I can confirm it.
```

## Day 4 · Logins attackers love (Authentication & social login) · Part A · Passwords and sessions

```
Review how this app stores passwords and sessions. Switch password hashing to argon2 or bcrypt and re-hash old hashes on the next login. Store the session in an HttpOnly, Secure, SameSite=Lax cookie instead of localStorage. Make access tokens expire in 15 minutes with a rotating refresh token, and make logout revoke the session on the server. List any place a password or token could end up in logs.

To match our app:
- Keep the access token a JWT signed with AUTH_SECRET, and set the cookie in POST /api/auth/login.
- Set Secure on the cookie on my laptop too, not only in production. Chrome allows it on localhost.
- POST /api/auth/refresh gives a new refresh token every time and answers 401 for a used one.
- After logout, GET /api/auth/me answers 401 for the old session, so keep sessions in a database table.
```

This is a big change, so send this right after it:

```
Do this in four steps, and stop after each one so I can test it: hashing, then the cookie, then expiry and refresh, then logout.
```

## Day 4 · Logins attackers love (Authentication & social login) · Part B · Login flows attackers love

```
Add abuse protection to login, OTP and password reset. Allow 5 login tries per account per 15 minutes and 20 per IP, with a temporary lockout that grows each time. Allow 3 OTP sends per phone number per 10 minutes. Make reset tokens single-use and expire in 15 minutes. Return the same message whether or not the email exists. For Google and GitHub login, only link to an existing account when the provider confirms the email is verified, and check the state value on the callback. Put every limit in a config file I can change.

To match our app:
- Answer 429 when a limit is reached. Read the visitor's IP from the first entry of x-forwarded-for.
- Keep the routes /api/auth/google and /api/auth/github and their /callback.
```

**Optional bonus: connect real Google login.** Follow the steps in [docs/days/day04.md](docs/days/day04.md) first.

Finish Day 4 first, with 10 of 10.

```
Connect real Google login in src/lib/social-login.ts. First show me how the practice login works now, then make the smallest change.

Add a setting called GOOGLE_LOGIN_MODE with two values. "practice" is the default and must keep working with the fake Google, so npm run check:day4 still passes. "real" uses Google. GitHub stays on the practice service.

In real mode:
- Send the user to https://accounts.google.com/o/oauth2/v2/auth and ask only for openid, email and profile.
- On the server, swap the code at https://oauth2.googleapis.com/token. Send a form-encoded POST with code, client_id, client_secret, redirect_uri and grant_type=authorization_code.
- Read the user from https://openidconnect.googleapis.com/v1/userinfo.

Security rules:
- Keep the state check. Store a random state in an HttpOnly, SameSite=Lax cookie for 10 minutes, use it once, and refuse a callback that doesn't match.
- Save the provider and Google's sub with our user ID in a new table with a unique rule. Look users up by sub first, not by email.
- Create a new account only when email_verified is true.
- If the email already belongs to an account with a password, ask for that password once before linking the two.
- Never log the code, the tokens or the client secret, and never send the secret to the browser.

If the user cancels or Google returns an error, go back to /login with a friendly message. Add the new settings to .env.example with empty values. Don't add any package. Show me the diff file by file.
```

## Day 5 · Who can see what (Authorization: IDOR & RLS)

```
List every API route and database query in this app. For each, tell me who should be allowed to call it, and whether the code actually checks that the record belongs to the logged-in user (or their company). Add the missing ownership and role checks on the server, and write row-level security policies for every table so users can only read and change their own rows. Return 404 for records that aren’t theirs.

To match our app:
- Customers get 403 on every /api/admin route.
- Our data API runs as the database role vibekart_anon and passes the user's ID in request.user_id. Write the policies for that role.
```

## Day 6 · Never trust input (Injection, XSS & CSRF) · Part A · Never trust input

```
Find every place this app takes user input: body, query, params, headers and files. Add a server-side schema for each one with types, lengths and allowed values. Replace any SQL built from strings with parameterised queries, any shell call that uses user input with a library call, and any user-controlled file path with an allowlist. On updates, accept only the fields I list. Show me each change.

The only fields a user may update in their profile are name and phone.

To match our app:
- Answer 400 for anything that doesn't fit. Don't quietly clean it or ignore it.
- This includes SQL text in the search box, and an uploaded file whose name has characters other than letters, numbers, spaces, dots, dashes, underscores and brackets.
- Still allow letters from every language, such as Hindi.
```

## Day 6 · Never trust input (Injection, XSS & CSRF) · Part B · Attacks through the browser

```
Harden this app against browser attacks. Make sure no user content is rendered as raw HTML; sanitise where rich text is needed. Add security headers: a Content-Security-Policy without unsafe-inline, frame-ancestors ‘none’, HSTS, X-Content-Type-Options and Referrer-Policy. Restrict CORS to <my domains>. Add CSRF protection to every route that changes data, and make ?next= accept only relative paths.

Make every page render fresh on each visit, so the CSP nonce also works in the production build.
Show me the diff file by file.

To match our app:
- Compare the Origin header with our own address on every request that changes data, and answer 403 for other sites.
- Send all the security headers on my laptop too, not only in production.
```

Replace `<my domains>` with `http://localhost:3000` and your Vercel URL.

## Day 7 · Design your data (Schema design & migrations)

```
Review this schema. Point out duplicated data, missing foreign keys, missing unique constraints, and time columns without a time zone. Then write migrations, each with an up and a down step, that add foreign keys with sensible ON DELETE rules, a unique index on lower(email), and convert times to timestamptz. Don’t drop any data, and explain each migration in one line.

To match our app:
- Treat the existing times as UTC when you convert them.
```

That prompt fixes the database. Three fixes are in the code, so ask for them separately:

```
Now fix three things in the code, with the smallest change for each. 1) Save and compare emails in lower case at signup and at login. 2) In src/app/api/admin/sale/route.ts, treat the admin's date as India time and save it as UTC. 3) In src/lib/text.ts, stop removing Hindi letters and emoji. Also check that my Day 6 input rules allow emoji in product names. Show me the diff file by file.
```

## Day 8 · Secrets, uploads and packages (Encryption & supply-chain security) · Part A · Secrets and encryption

```
Make this app redirect all HTTP to HTTPS and send an HSTS header. Encrypt the PAN column at field level with a key from an environment variable, and migrate the existing rows. Add an audit_log table that records actor, action, target, time and IP for every admin action. Write a short runbook for rotating the database password without downtime.

First list every column that contains a PAN, including GSTIN.
Never print the key.
Show me the diff file by file.

To match our app:
- Redirect only when the x-forwarded-proto header says http, and never on localhost. Do this in development mode too.
- An admin refund must add one row to audit_log.
```

## Day 8 · Secrets, uploads and packages (Encryption & supply-chain security) · Part B · Uploads, packages and bots

```
Check every package in package.json: does it exist on the npm registry, how many weekly downloads does it have, when was it last updated, and does it have known vulnerabilities? Flag anything suspicious and don’t install anything new. Then add upload limits: 5 MB max, images only (checked by file content), re-encode images, private storage. Block private and internal IP addresses in the fetch-by-URL feature.

Show me the diff file by file.

To match our app:
- Answer 413 for a file over 5 MB before you read all of it. Reject SVG files. Don't follow redirects when you fetch a link.
```

Next, remove the fake package:

```
Remove the package razorpay-payment-verify-utils and its vendor folder. Replace it with one small function in our own code that does the same job. Show me every file that used it.
```

Then stop the bots:

```
Add Cloudflare Turnstile to the signup page, and limit signups per IP address. Use the test keys from docs/days/day08.md. Check the token on the server only when TURNSTILE_SECRET_KEY is set. Add the turnstileToken field to the signup schema, and allow https://challenges.cloudflare.com for scripts and frames in our CSP. Don't add any package.
```

## Day 9 · Fast queries (Indexing & query performance)

```
This page is slow: <route>. Count how many database queries it runs and show me the EXPLAIN output for the slowest ones. Fix N+1 queries by batching or joining, add only the indexes EXPLAIN shows are needed, add cursor pagination with a maximum page size of 50, and switch to the pooled connection string. Show before and after timings.

To match our app:
- Keep ?page= working too.
```

Replace `<route>` with `GET /api/products`.

Then run it for search, with one extra need:

```
Now do the same for GET /api/search. Replace the ILIKE search with Postgres full-text search and an index. A partial word must still work: "pho" should find "phone". Hindi names must work too. Show me EXPLAIN before and after.
```

## Day 10 · Two people, one item (Transactions & race conditions)

```
Make checkout safe under concurrency. Wrap the stock check, stock decrement and order creation in one transaction, using an atomic update (stock = stock - 1 WHERE stock > 0) so stock can never go negative. Add an Idempotency-Key header on POST /orders, backed by a table, so retries return the first result. Write a test that fires 500 parallel purchases at 1 item in stock.

If the payment provider fails, leave no order and put the stock back.
Make the checkout page send one key per checkout and disable the button after the first tap.

To match our app:
- The same key from two different users must never clash.
```

## Day 11 · Protect your users’ data (Backups & data privacy) · Part A · Don’t lose data

```
Don’t run any destructive commands. Instead: write a step-by-step restore runbook for our database host, change order deletion to a soft delete with a deleted_at column (and filter it in every query), and switch file access to a private bucket with signed URLs that expire in 5 minutes. List every place that currently serves files publicly.

Show me the diff file by file.

To match our app:
- Keep our current routes. GET /api/files/invoice/<id> checks the owner, then gives a signed link on our own app.
- GET /api/storage/list must not show files to anyone, and the old public invoice links must stop working.
```

## Day 11 · Protect your users’ data (Backups & data privacy) · Part B · Your users’ data rights

```
Find every place this app logs or sends personal data: phone, email, address, OTP and IP. Add a redaction step to the logger. Add a delete-my-account flow that removes personal data and anonymises orders we must keep for tax, and an export endpoint that returns only the user’s own data as JSON. Then list exactly what personal data we collect and where it goes, so I can write an honest privacy page.

To match our app:
- Use DELETE /api/me for deleting the account and GET /api/me/export for the export.
- Ask "Are you sure?" on the page. The DELETE route itself needs only the login, with no extra fields.
```

The consent banner isn't in that prompt. Ask for it next:

```
Add a consent banner for analytics. Send nothing to any analytics address until the visitor clicks Accept. Show Accept and Decline with the same size and style. Remember the choice, and add a link in the footer to change it later. Don't add any package.
```

## Day 12 · APIs other people can use (REST API design & rate limiting)

```
Standardise this API. Every error should return { error: { code, message, requestId } } with the right status code and no stack traces. Move the current routes under /v1 without changing their response shape. Add per-API-key rate limits that return 429 with Retry-After. Generate an OpenAPI spec from the routes and point out any endpoint whose real response doesn’t match it.

Only move the partner API to /api/v1. Keep the website's own routes where they are.
Update every page that shows an error to read error.message.

To match our app:
- Allow 60 requests a minute for each key, and count them in the database. The partner list becomes GET /api/v1/products.
```

## Day 13 · Work in the background (Queues & cron jobs)

```
Place Order currently sends the email, creates the invoice and notifies the seller before it responds. Move those three steps to background jobs using <a Postgres-based queue or your host’s queue>. Give every outside call a 5-second timeout, retries with exponential backoff and jitter (max 5), and a dead letter queue with an alert. Make each job safe to run twice. The order must respond in under 1 second even when email is down.

Add a lock so the daily digest can never run twice at once.
Show me the diff file by file.

To match our app:
- Show failed jobs to admins at GET /api/admin/dead-letters, with the email address or order number.
```

Replace the `<...>` part with `a Postgres-based queue`. Your Neon database is enough.

If the AI makes a separate worker, ask one more thing:

```
What is the exact command to start this worker on my laptop? Add it to package.json as "worker". What happens to the jobs if I stop the worker and start it again later?
```

## Day 14 · Webhooks and money (Webhooks & payments) · Part A · Webhooks, real-time and email

```
Secure the payment webhook: verify the provider’s signature and timestamp using the official SDK, reject anything invalid with 401, store each event ID and skip duplicates, respond 200 immediately and process the event in a background job. If I own a domain, also list the exact SPF, DKIM and DMARC DNS records I need for <domain> with <email provider>.

Razorpay retries for 24 hours, so do not reject old events; use the event ID to skip duplicates.
Show me the diff file by file.

To match our app:
- Check the signature on the raw request body, before you parse the JSON.
- After a real webhook, the order must show as paid within 15 seconds.
```

No domain? Delete the sentence that starts with "If I own a domain".

Then make the order page update by itself:

```
On the order page, show the payment status live with Server-Sent Events instead of asking again and again. A user may listen only to their own order. Close the connection when the order is paid or the page is closed. Show me the diff file by file.
```

## Day 14 · Webhooks and money (Webhooks & payments) · Part B · Taking money

```
Review our Razorpay integration. An order must be marked paid only after the server verifies the payment signature, never from the browser. Add a reconciliation job that checks pending orders against Razorpay every 10 minutes. Make refunds idempotent. Show me every place where money amounts are calculated, and switch them to integer paise instead of floating point.

Keep existing API fields in rupees and add new paise fields.
Check that the paid amount matches the order.

To match our app:
- Build the reconciliation job in our existing route, POST /api/cron/reconcile, protected by CRON_SECRET.
- Each run checks every pending order, including one made a moment ago.
```

Then add the tax invoice:

```
Add GST lines and a running invoice number to the invoice PDF. Use CGST and SGST when the seller and buyer are in the same state, and IGST when they are not. Read the tax rate from one settings file, so my CA can confirm it. Show the seller's GSTIN by decrypting it on the server only. Never change an invoice after it is issued.
```

## Day 15 · AI that doesn’t lie or leak (Prompt injection & RAG)

```
Harden our shopping assistant. Write a system prompt that limits it to product and order questions, but don’t rely on the prompt alone: give it read-only tools only, have the server enforce prices and coupons, validate every response against a JSON schema, and answer policy questions only from our policy docs with citations (say “I don’t know” otherwise). Strip phone numbers and addresses before calling the model. Write 30 eval cases, including 10 injection attempts.

Put each policy in the prompt as [slug] text.
Show me the diff file by file.

To match our app:
- If an answer contains a coupon code or text from the system prompt, send a short, friendly refusal instead, not an error.
```

Then set up the open book:

```
Set up RAG over the policy_docs table with pgvector. Write a migration that enables the vector extension and adds a vector(256) column. Create the embeddings with the provider's /v1/embeddings endpoint. For each question, find the 2 closest policies and add only those to the prompt as [slug] text. Re-create the embedding when a policy changes. Show me the diff file by file.
```

## Day 16 · AI that doesn’t bankrupt you (AI cost control)

```
Add cost controls to every LLM call: log input and output tokens and cost per request with the user ID; enforce daily limits per plan (free 20 messages, pro 200); trim chat history to the last 10 messages plus a summary; set a 15-second timeout with a fallback to <smaller model>; retry 429s with backoff; stream responses; cache answers to identical non-personal questions for 24 hours.

Include the review summary button.
Keep the total time for one answer under 20 seconds.
Put the prompt version in the cache key.

To match our app:
- Count each message in one atomic step before the AI call. Keep every AI request under 4,000 input tokens.
- An answer is personal only when it uses the customer's own data, such as their orders or address. A number in the question doesn't make it personal.
```

Replace `<smaller model>` with `vibe-small`.

## Day 17 · Fast and usable on any phone (Frontend performance & accessibility) · Part A · Fast on a 4G phone

```
Run a bundle analysis and list the 10 biggest dependencies with lighter alternatives. Code-split routes, convert images to the framework’s image component with proper sizes and lazy loading, add long cache headers for hashed static files, debounce the search box by 300 ms, and add a CI check that fails if the main JavaScript bundle grows over 200 KB gzipped.

Don't change how any page looks.
Test login on a production build.

To match our app:
- All JavaScript that the home page loads must add up to 200 KB or less, gzipped.
```

## Day 17 · Fast and usable on any phone (Frontend performance & accessibility) · Part B · Product polish

```
Review the checkout flow for accessibility: missing labels, missing alt text, buttons without names, focus order, colour contrast and keyboard traps. Fix them so the whole checkout works by keyboard alone. Add an error boundary around the reviews widget, custom 404 and 500 pages, page titles and meta descriptions, a sitemap and robots.txt.

Use real buttons and links. Don't change the design.
Show me the diff file by file.

To match our app:
- Nothing may scroll sideways on a screen 360 pixels wide.
```

## Day 18 · Fast server, ready for a spike (Caching & horizontal scaling) · Part A · Fast on the server

```
Profile <route> under load and show me where the time goes. Cache product reads in <Redis or in-memory> with a 5-minute TTL, and invalidate the cache whenever a product is updated. Look for memory leaks: global collections that only grow, intervals or listeners that are never cleared. Use the load script (npm run load) to send 200 users at once to <route>, and show me the before and after results.

Never use the cache to decide stock at checkout.

To match our app:
- After a price change, GET /api/products/<id> must show the new price within 5 seconds.
```

Replace `<route>` with `GET /api/products/1`, and `<Redis or in-memory>` with `in-memory for now`.

## Day 18 · Fast server, ready for a spike (Caching & horizontal scaling) · Part B · Surviving a spike

```
Make this app safe to run on several instances. Find everything stored in server memory or on local disk (sessions, uploads, caches, rate-limit counters) and move it to <Redis, object storage or the database>. Add a SIGTERM handler that stops accepting new requests, finishes in-flight ones within 25 seconds, then exits. Then I’ll test it with npm run two-servers, which runs two copies of the app behind a simple load balancer.

Keep the limits and cache times the same.

To match our app:
- In src/instrumentation.ts, remove the line that stops the server at once. Next.js already finishes running requests.
```

Replace `<Redis, object storage or the database>` with `the database`, or with `Upstash Redis` if you made a free account.

## Day 19 · Test it, ship it safely (CI/CD & feature flags) · Part A · Tests and pipelines

```
Write tests for checkout: unit tests for pricing and discounts (including 0%, 100% and invalid codes), an integration test for POST /orders against a test database, and one Playwright test for the full checkout. Add a GitHub Actions workflow that runs them on every pull request. Before you finish, break the discount logic on purpose and confirm the tests fail.

Keep npm test to unit tests only, because the required CI job has no database.
Put integration and E2E tests in separate commands and a separate job.
Keep applyPercent in src/lib/money.ts.
Tell me before adding any package.

To match our app:
- Keep the GitHub job named test. Use Node's built-in test runner for the unit tests.
- Write the full checkout test with the package @playwright/test. You may add this one package.
```

## Day 19 · Test it, ship it safely (CI/CD & feature flags) · Part B · Releasing safely

```
Put the new checkout behind a feature flag that turns on for 10% of users, chosen consistently by user ID. Add a kill switch for the AI assistant that can be flipped from an admin setting without a deploy and takes effect within 60 seconds. Write ROLLBACK.md with the exact steps and commands to return to the previous version on <host>.

Show me a test that about 10% of 1,000 user IDs get the flag.

To match our app:
- Keep isFeatureEnabled("new-checkout", userId) in src/lib/flags.ts.
- Use the admin setting assistant_enabled, and answer 503 when the assistant is off.
- Save ROLLBACK.md in the project folder with these headings: Steps, Commands and Verify. Put the commands in a code block, and leave nothing in angle brackets for me to fill in.
```

Replace `<host>` with `Vercel`.

## Day 20 · Watch it, fix it when it breaks (Monitoring & incident response) · Part A · See problems before users tweet

```
Replace console.log with a structured JSON logger that adds a request ID, route, user ID (not email) and duration to every line and redacts secrets. Add <Sentry> for error tracking on frontend and backend. Suggest a dashboard with error rate, p95 latency and traffic, plus two alerts: error rate over 2% for 5 minutes, and p95 over 1.5 seconds.

Give background jobs a request ID too.
Show me 5 sample log lines.

To match our app:
- Every line sent to the log tool must be one JSON object with a requestId.
```

Replace `<Sentry>` with `Sentry`.

## Day 20 · Watch it, fix it when it breaks (Monitoring & incident response) · Part B · When it goes down anyway

```
Add /healthz (liveness, no dependencies) and /readyz (checks the database and queue with a 2-second timeout). Draft an SLO document for availability and checkout latency with realistic targets for a small startup. Then, from this incident timeline <paste>, write a blameless postmortem: summary, impact, timeline, root cause, what went well, and action items with owners.

Show me /readyz answering 503 when the database is off.

To match our app:
- When the database is off, /readyz answers 503 within 3 seconds and /healthz still answers 200.
- Save the postmortem as POSTMORTEM.md in the project folder with these headings: Summary, Impact, Timeline, Root cause, What went well and Action items. Put the action items in a table: Action, Owner, Due.
```

Use it in two parts: health checks and the SLO first, then the postmortem after the drill. Replace `<paste>` with your own real timeline.

## Day 21 · Launch day: the final audit (Production-readiness audit)

```
Act as a senior reviewer. Audit this app for production readiness using this checklist: <paste the course checklist>. For each item, say pass, fail or unsure, with the file and line as evidence. Don’t fix anything yet. Rank the failures by risk to users and to the business.
```

Use this prompt in the live round:

```
Something in this app is wrong: <what you saw, and the steps>. Don't change any code yet. Look at the recent changes first. Tell me the most likely cause, the file and line, and how I can prove it. Then suggest the smallest fix and what else it could affect.
```
