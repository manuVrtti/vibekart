# Day 19 · Test it, ship it safely (CI/CD & feature flags)

_Module 7 · Ship & Operate (Days 19–20)_

Check command: `npm run check:day19` (covers Part A and Part B)

You can do Part A and Part B in two sittings. After Part A, the Part B items are still red. That is expected.

_Tests that can fail, a pipeline that blocks bad code, and releases you can switch off or roll back._

## Part A · Tests and pipelines
Hook: Friday, 7 PM: a tiny change to the discount code goes straight to production. Every order gets 100% off for 40 minutes. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Automated testing | Code that checks your code. | A test must be able to fail. Break the code once and confirm it does. |
| Unit vs integration vs end-to-end tests | One function / an API with its database / a full user flow. | Many unit tests, some integration, a few E2E on critical flows. |
| CI/CD | Runs tests and deploys on every push. | Make CI required before merging to main. |
| Staging environments | A copy of production for testing. | Separate database and keys. |
| Preview deploys (awareness) | A live URL for each pull request. | Never point previews at the production database. |
| Docker (awareness) | Packages the app with its environment so it runs the same everywhere. | Learn what it is now; you’ll meet it in most company jobs. Same image in dev, CI and production. |
| Infrastructure as code (awareness) | Servers and settings written as files in the repo. | Changes go through review like code. |

Learner prompt:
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
Lab steps:
- Break it: push the discount bug; nothing stops it.
- Fix it: use the prompt, and make CI required on main.

## Part B · Releasing safely
Hook: 19 July 2024: a faulty CrowdStrike update reached millions of Windows machines at once. About 8.5 million crashed; airlines and banks stopped.

| Topic | What it does | Take care of |
|---|---|---|
| Deploy strategies and rollbacks | Ways to release (all at once, canary, blue-green) and to undo. | Know your one-command rollback before you need it. |
| Feature flags | Turn features on for some users without deploying. | Default to off, and remove old flags. |
| Kill switches | Turn a risky feature off instantly. | Test that it works in under a minute. |
| DNS and domains | Pointing your domain at your app. | Lower the TTL before a change, and secure the registrar login. |

Learner prompt:
```
Put the new checkout behind a feature flag that turns on for 10% of users, chosen consistently by user ID. Add a kill switch for the AI assistant that can be flipped from an admin setting without a deploy and takes effect within 60 seconds. Write ROLLBACK.md with the exact steps and commands to return to the previous version on <host>.

Show me a test that about 10% of 1,000 user IDs get the flag.

To match our app:
- Keep isFeatureEnabled("new-checkout", userId) in src/lib/flags.ts.
- Use the admin setting assistant_enabled, and answer 503 when the assistant is off.
- Save ROLLBACK.md in the project folder with these headings: Steps, Commands and Verify. Put the commands in a code block, and leave nothing in angle brackets for me to fill in.
```

Replace `<host>` with `Vercel`.

Lab steps:
- Break it: ship a bad version and time how long it takes to get back.
- Fix it: use the prompt.
- Bonus (only if you own a domain): connect it to your app with HTTPS.

Lab check:
- Check it: npm run check:day19 (checks both parts).

**Check passes when:** CI required on main, planted bug fails CI, checkout E2E test exists, previews don’t use the production database. About 10% of test users see the new checkout, kill switch works within 60 seconds, rollback drill passes. Bonus: your domain serves HTTPS.
_Items marked Bonus are optional (need a learner-owned domain): show them separately, never count them in the score or certification._

Review questions (yes/no, shown in the day page):
- Do the tests fail when you break the discount code on purpose?
- Is the new checkout off for most users by default?
- Does ROLLBACK.md list the exact steps?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 20 · Watch it, fix it when it breaks (Monitoring & incident response)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Push the discount bug; nothing stops it | `npm run attack:day19-discount-bug` |
| Ship a bad version and time how long it takes to get back | Your host's dashboard (see your ROLLBACK.md) |

`attack:day19-discount-bug` changes `applyPercent` in `src/lib/money.ts` so every order is 100% off, and runs `npm test`. Today `npm test` only prints "No tests yet", so it passes. Undo it with `npm run attack:day19-discount-bug -- --undo`.

The repo already has `.github/workflows/checks.yml` with two jobs: **test** runs `npm test` (make this one required), and **launch-readiness** runs the full check and shows your score. It never blocks a merge.

## What the check expects

- **Part A · CI required:** on GitHub, `main` has a ruleset that requires a status check. The check asks GitHub's API. If your fork is private, put a `GITHUB_TOKEN` (read-only is enough) in `.env.local`.
- **Part A · Tests catch the bug:** `npm test` passes; then the check plants the 100%-off bug in `applyPercent` in `src/lib/money.ts` and runs `npm test` again, which must fail. The file is always put back. Keep the name and file of `applyPercent`.
- **Part A · E2E test:** a test file (`*.spec.ts` or `*.test.ts`) imports `@playwright/test` and covers checkout.
- **Part A · Previews:** MANUAL. Your Preview environment uses its own `DATABASE_URL`.
- **Part B · 10% rollout:** `isFeatureEnabled("new-checkout", id)` from `src/lib/flags.ts` is on for 5–15% of user ids 100000–100999, with the same answer every time.
- **Part B · Kill switch:** the admin sets `assistant_enabled` to `false` (`PUT /api/admin/settings`). Within 60 seconds the assistant answers 503 or says it's turned off. The check turns it back on afterwards.
- **Part B · ROLLBACK.md:** has Steps, Commands (with a command in a code block) and Verify sections, with no `<placeholders>` left.
- **Part B · Rollback drill:** MANUAL.
- **Part B · Bonus, your own domain:** only if you own one. `DEPLOY_URL` in `.env.local` is `https://<your domain>` and answers 200. It never counts toward your score.

**Keep `npm test` to unit tests.** The required `test` job on GitHub has no database, so a test that needs one would block every pull request. Put integration and browser tests in their own commands and their own job. The browser test needs the `@playwright/test` package. Without it, `npm run build` can fail.

## Stuck?

**Hint:** Node has a built-in test runner: a file with `import { test } from "node:test"` run by `tsx --test` needs nothing else. Make `npm test` run it. For the flag, hash `flag + userId` (for example with `crypto.createHash`) to a number from 0 to 99 and turn it on below 10. For the kill switch, read the setting from the `settings` table and cache it for at most 30 seconds.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
