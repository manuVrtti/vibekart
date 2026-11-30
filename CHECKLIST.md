# Production-readiness checklist

Run this on any app before you hand it over: VibeKart on Day 21, then your own projects.
For each item answer **pass**, **fail** or **unsure**, with the file and line as evidence. Fix the riskiest failures first.
Paste it into the Day 21 prompt (see [PROMPTS.md](PROMPTS.md)).

## Foundations
- [ ] No secret key in client code, the browser bundle or git history. Leaked keys are rotated.
- [ ] `.env` files are git-ignored; `.env.example` lists every variable with no real values.
- [ ] APIs return the right status codes (400, 401, 403, 404, 500), not 200 for everything.
- [ ] AI-written changes were reviewed as a diff on a branch, not pasted straight into main.
- [ ] Every `async` call is awaited, and errors are caught.

## Security
- [ ] Passwords are hashed with bcrypt or argon2, never MD5 or plain text.
- [ ] Sessions are in HttpOnly, Secure cookies, not in localStorage.
- [ ] Logins, OTPs and password resets are rate-limited.
- [ ] Every request that reads or changes a record checks that the user owns it (no IDOR).
- [ ] Admin and seller routes check the role on the server.
- [ ] Every input is validated with a schema; SQL is parameterised; user HTML is escaped.
- [ ] Uploads are checked by content, size-limited and stored outside the web root.
- [ ] Security headers are set (CSP, HSTS, nosniff, frame-ancestors), CORS is an allowlist and cross-site writes are blocked.
- [ ] Personal data (PAN, phone) is encrypted or masked, and sensitive actions are in an audit log.
- [ ] `npm audit` shows no high or critical vulnerabilities.

## Data
- [ ] Every query a page runs is indexed; no N+1 queries; list endpoints are paginated.
- [ ] Money changes happen in transactions; stock and coupons can't go below zero under load.
- [ ] Migrations are small and reversible, and have been run on staging first.
- [ ] Backups exist and a restore has been tested. Deletes are soft where data matters.

## APIs, background work and money
- [ ] Every API error has one shape with a request ID, and never a stack trace.
- [ ] Public APIs are versioned and rate-limited per key.
- [ ] Slow or flaky work (emails, invoices) runs in a queue with retries and a dead-letter list.
- [ ] Scheduled jobs can't run twice at once.
- [ ] Payments are confirmed only by a verified webhook or a server-side check, never by the browser.
- [ ] Webhooks check the signature and ignore repeats of the same event.
- [ ] Refunds can't happen twice. A reconcile job catches missed webhooks.

## AI features
- [ ] The model can't change prices, coupons or data: tools are read-only and checked on the server.
- [ ] No secrets or other users' personal data in prompts.
- [ ] Policy answers come only from your own documents and cite them.
- [ ] Per-user limits, a timeout, a fallback model and a spend cap are in place.

## Performance and scale
- [ ] Mobile Lighthouse performance is 85 or more; JavaScript and images are within budget.
- [ ] Checkout works by keyboard alone; axe finds no serious problems; nothing scrolls sideways at 360 px.
- [ ] Hot reads are cached with a TTL and invalidated on update.
- [ ] Memory stays flat under a 10-minute load test.
- [ ] No session, upload or counter lives in one server's memory. SIGTERM lets running requests finish.

## Ship and operate
- [ ] Tests can fail (break the code once and see them fail), and CI must pass before merging to main.
- [ ] Previews and staging never use the production database.
- [ ] Risky features sit behind a flag with a kill switch. Rollback steps are written down and practised.
- [ ] Logs are JSON with a request ID and no secrets. Errors are tracked.
- [ ] Alerts fire on error rate and latency. An uptime monitor watches `/readyz`.
- [ ] There is a status page, and every incident gets a blameless postmortem with owned action items.
