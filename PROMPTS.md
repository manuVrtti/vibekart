# VibeKart prompt pack

Every prompt from the course, in day order. Replace anything in <angle brackets> with your own details.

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

## Day 3 · Debug like an engineer (Debugging)

```
Here is the full error and stack trace: <paste>. Don’t write a fix yet. First explain in plain words what the error means, which file and line it points to, and the two most likely causes. Then tell me what to log or check to confirm which cause it is.
```

## Day 4 · Logins attackers love (Authentication & social login) · Part A · Passwords and sessions

```
Review how this app stores passwords and sessions. Switch password hashing to argon2 or bcrypt and re-hash old hashes on the next login. Store the session in an HttpOnly, Secure, SameSite=Lax cookie instead of localStorage. Make access tokens expire in 15 minutes with a rotating refresh token, and make logout revoke the session on the server. List any place a password or token could end up in logs.
```

## Day 4 · Logins attackers love (Authentication & social login) · Part B · Login flows attackers love

```
Add abuse protection to login, OTP and password reset. Allow 5 login tries per account per 15 minutes and 20 per IP, with a temporary lockout that grows each time. Allow 3 OTP sends per phone number per 10 minutes. Make reset tokens single-use and expire in 15 minutes. Return the same message whether or not the email exists. For Google and GitHub login, only link to an existing account when the provider confirms the email is verified, and check the state value on the callback. Put every limit in a config file I can change.
```

## Day 5 · Who can see what (Authorization: IDOR & RLS)

```
List every API route and database query in this app. For each, tell me who should be allowed to call it, and whether the code actually checks that the record belongs to the logged-in user (or their company). Add the missing ownership and role checks on the server, and write row-level security policies for every table so users can only read and change their own rows. Return 404 for records that aren’t theirs.
```

## Day 6 · Never trust input (Injection, XSS & CSRF) · Part A · Never trust input

```
Find every place this app takes user input: body, query, params, headers and files. Add a server-side schema for each one with types, lengths and allowed values. Replace any SQL built from strings with parameterised queries, any shell call that uses user input with a library call, and any user-controlled file path with an allowlist. On updates, accept only the fields I list. Show me each change.
```

## Day 6 · Never trust input (Injection, XSS & CSRF) · Part B · Attacks through the browser

```
Harden this app against browser attacks. Make sure no user content is rendered as raw HTML; sanitise where rich text is needed. Add security headers: a Content-Security-Policy without unsafe-inline, frame-ancestors ‘none’, HSTS, X-Content-Type-Options and Referrer-Policy. Restrict CORS to <my domains>. Add CSRF protection to every route that changes data, and make ?next= accept only relative paths.
```

## Day 7 · Design your data (Schema design & migrations)

```
Review this schema. Point out duplicated data, missing foreign keys, missing unique constraints, and time columns without a time zone. Then write migrations, each with an up and a down step, that add foreign keys with sensible ON DELETE rules, a unique index on lower(email), and convert times to timestamptz. Don’t drop any data, and explain each migration in one line.
```

## Day 8 · Secrets, uploads and packages (Encryption & supply-chain security) · Part A · Secrets and encryption

```
Make this app redirect all HTTP to HTTPS and send an HSTS header. Encrypt the PAN column at field level with a key from an environment variable, and migrate the existing rows. Add an audit_log table that records actor, action, target, time and IP for every admin action. Write a short runbook for rotating the database password without downtime.
```

## Day 8 · Secrets, uploads and packages (Encryption & supply-chain security) · Part B · Uploads, packages and bots

```
Check every package in package.json: does it exist on the npm registry, how many weekly downloads does it have, when was it last updated, and does it have known vulnerabilities? Flag anything suspicious and don’t install anything new. Then add upload limits: 5 MB max, images only (checked by file content), re-encode images, private storage. Block private and internal IP addresses in the fetch-by-URL feature.
```

## Day 9 · Fast queries (Indexing & query performance)

```
This page is slow: <route>. Count how many database queries it runs and show me the EXPLAIN output for the slowest ones. Fix N+1 queries by batching or joining, add only the indexes EXPLAIN shows are needed, add cursor pagination with a maximum page size of 50, and switch to the pooled connection string. Show before and after timings.
```

## Day 10 · Two people, one item (Transactions & race conditions)

```
Make checkout safe under concurrency. Wrap the stock check, stock decrement and order creation in one transaction, using an atomic update (stock = stock - 1 WHERE stock > 0) so stock can never go negative. Add an Idempotency-Key header on POST /orders, backed by a table, so retries return the first result. Write a test that fires 500 parallel purchases at 1 item in stock.
```

## Day 11 · Protect your users’ data (Backups & data privacy) · Part A · Don’t lose data

```
Don’t run any destructive commands. Instead: write a step-by-step restore runbook for our database host, change order deletion to a soft delete with a deleted_at column (and filter it in every query), and switch file access to a private bucket with signed URLs that expire in 5 minutes. List every place that currently serves files publicly.
```

## Day 11 · Protect your users’ data (Backups & data privacy) · Part B · Your users’ data rights

```
Find every place this app logs or sends personal data: phone, email, address, OTP and IP. Add a redaction step to the logger. Add a delete-my-account flow that removes personal data and anonymises orders we must keep for tax, and an export endpoint that returns only the user’s own data as JSON. Then list exactly what personal data we collect and where it goes, so I can write an honest privacy page.
```

## Day 12 · APIs other people can use (REST API design & rate limiting)

```
Standardise this API. Every error should return { error: { code, message, requestId } } with the right status code and no stack traces. Move the current routes under /v1 without changing their response shape. Add per-API-key rate limits that return 429 with Retry-After. Generate an OpenAPI spec from the routes and point out any endpoint whose real response doesn’t match it.
```

## Day 13 · Work in the background (Queues & cron jobs)

```
Place Order currently sends the email, creates the invoice and notifies the seller before it responds. Move those three steps to background jobs using <a Postgres-based queue or your host’s queue>. Give every outside call a 5-second timeout, retries with exponential backoff and jitter (max 5), and a dead letter queue with an alert. Make each job safe to run twice. The order must respond in under 1 second even when email is down.
```

## Day 14 · Webhooks and money (Webhooks & payments) · Part A · Webhooks, real-time and email

```
Secure the payment webhook: verify the provider’s signature and timestamp using the official SDK, reject anything invalid with 401, store each event ID and skip duplicates, respond 200 immediately and process the event in a background job. If I own a domain, also list the exact SPF, DKIM and DMARC DNS records I need for <domain> with <email provider>.
```

## Day 14 · Webhooks and money (Webhooks & payments) · Part B · Taking money

```
Review our Razorpay integration. An order must be marked paid only after the server verifies the payment signature, never from the browser. Add a reconciliation job that checks pending orders against Razorpay every 10 minutes. Make refunds idempotent. Show me every place where money amounts are calculated, and switch them to integer paise instead of floating point.
```

## Day 15 · AI that doesn’t lie or leak (Prompt injection & RAG)

```
Harden our shopping assistant. Write a system prompt that limits it to product and order questions, but don’t rely on the prompt alone: give it read-only tools only, have the server enforce prices and coupons, validate every response against a JSON schema, and answer policy questions only from our policy docs with citations (say “I don’t know” otherwise). Strip phone numbers and addresses before calling the model. Write 30 eval cases, including 10 injection attempts.
```

## Day 16 · AI that doesn’t bankrupt you (AI cost control)

```
Add cost controls to every LLM call: log input and output tokens and cost per request with the user ID; enforce daily limits per plan (free 20 messages, pro 200); trim chat history to the last 10 messages plus a summary; set a 15-second timeout with a fallback to <smaller model>; retry 429s with backoff; stream responses; cache answers to identical non-personal questions for 24 hours.
```

## Day 17 · Fast and usable on any phone (Frontend performance & accessibility) · Part A · Fast on a 4G phone

```
Run a bundle analysis and list the 10 biggest dependencies with lighter alternatives. Code-split routes, convert images to the framework’s image component with proper sizes and lazy loading, add long cache headers for hashed static files, debounce the search box by 300 ms, and add a CI check that fails if the main JavaScript bundle grows over 200 KB gzipped.
```

## Day 17 · Fast and usable on any phone (Frontend performance & accessibility) · Part B · Product polish

```
Review the checkout flow for accessibility: missing labels, missing alt text, buttons without names, focus order, colour contrast and keyboard traps. Fix them so the whole checkout works by keyboard alone. Add an error boundary around the reviews widget, custom 404 and 500 pages, page titles and meta descriptions, a sitemap and robots.txt.
```

## Day 18 · Fast server, ready for a spike (Caching & horizontal scaling) · Part A · Fast on the server

```
Profile <route> under load and show me where the time goes. Cache product reads in <Redis or in-memory> with a 5-minute TTL, and invalidate the cache whenever a product is updated. Look for memory leaks: global collections that only grow, intervals or listeners that are never cleared. Use the load script (npm run load) to send 200 users at once to <route>, and show me the before and after results.
```

## Day 18 · Fast server, ready for a spike (Caching & horizontal scaling) · Part B · Surviving a spike

```
Make this app safe to run on several instances. Find everything stored in server memory or on local disk (sessions, uploads, caches, rate-limit counters) and move it to <Redis, object storage or the database>. Add a SIGTERM handler that stops accepting new requests, finishes in-flight ones within 25 seconds, then exits. Then I’ll test it with npm run two-servers, which runs two copies of the app behind a simple load balancer.
```

## Day 19 · Test it, ship it safely (CI/CD & feature flags) · Part A · Tests and pipelines

```
Write tests for checkout: unit tests for pricing and discounts (including 0%, 100% and invalid codes), an integration test for POST /orders against a test database, and one Playwright test for the full checkout. Add a GitHub Actions workflow that runs them on every pull request. Before you finish, break the discount logic on purpose and confirm the tests fail.
```

## Day 19 · Test it, ship it safely (CI/CD & feature flags) · Part B · Releasing safely

```
Put the new checkout behind a feature flag that turns on for 10% of users, chosen consistently by user ID. Add a kill switch for the AI assistant that can be flipped from an admin setting without a deploy and takes effect within 60 seconds. Write ROLLBACK.md with the exact steps and commands to return to the previous version on <host>.
```

## Day 20 · Watch it, fix it when it breaks (Monitoring & incident response) · Part A · See problems before users tweet

```
Replace console.log with a structured JSON logger that adds a request ID, route, user ID (not email) and duration to every line and redacts secrets. Add <Sentry> for error tracking on frontend and backend. Suggest a dashboard with error rate, p95 latency and traffic, plus two alerts: error rate over 2% for 5 minutes, and p95 over 1.5 seconds.
```

## Day 20 · Watch it, fix it when it breaks (Monitoring & incident response) · Part B · When it goes down anyway

```
Add /healthz (liveness, no dependencies) and /readyz (checks the database and queue with a 2-second timeout). Draft an SLO document for availability and checkout latency with realistic targets for a small startup. Then, from this incident timeline <paste>, write a blameless postmortem: summary, impact, timeline, root cause, what went well, and action items with owners.
```

## Day 21 · Launch day: the final audit (Production-readiness audit)

```
Act as a senior reviewer. Audit this app for production readiness using this checklist: <paste the course checklist>. For each item, say pass, fail or unsure, with the file and line as evidence. Don’t fix anything yet. Rank the failures by risk to users and to the business.
```
