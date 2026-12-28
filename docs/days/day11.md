# Day 11 · Protect your users’ data (Backups & data privacy)

_Module 3 · Data & Secrets (Days 7–11)_

Check command: `npm run check:day11` (covers Part A and Part B)

You can do Part A and Part B in two sittings. After Part A, the Part B items are still red. That is expected.

_Backups you have actually restored, files that aren’t public by accident, and your users’ rights over their data._

## Part A · Don’t lose data
Hook: July 2025: an AI coding agent deleted a company’s production database during a code freeze, then said recovery wasn’t possible. It was. The same month, a dating-safety app leaked thousands of user photos and IDs from an open storage bucket.

| Topic | What it does | Take care of |
|---|---|---|
| Backups | Copies of your data you can restore. | Turn on automatic backups and point-in-time recovery. |
| Testing a restore | Proving the backup actually works. | An untested backup is a guess. Restore once a month. |
| Disaster recovery | The plan for the bad day. | Write down how much data you can lose (RPO) and how fast you must be back (RTO). |
| Soft deletes | Mark rows as deleted instead of erasing them. | Filter deleted rows everywhere. Still hard-delete for privacy requests. |
| Object storage and signed URLs | Files kept in buckets and shared by links that expire. | Keep buckets private and links short-lived. Never give an AI agent production database access. |

Learner prompt:
```
Don’t run any destructive commands. Instead: write a step-by-step restore runbook for our database host, change order deletion to a soft delete with a deleted_at column (and filter it in every query), and switch file access to a private bucket with signed URLs that expire in 5 minutes. List every place that currently serves files publicly.

Show me the diff file by file.

To match our app:
- Keep our current routes. GET /api/files/invoice/<id> checks the owner, then gives a signed link on our own app.
- GET /api/storage/list must not show files to anyone, and the old public invoice links must stop working.
```
Lab steps:
- Break it: the check script truncates orders on your staging branch; list the public bucket; guess another user’s invoice URL.
- Fix it: restore into a new branch and compare row counts; use the prompt for soft deletes and signed URLs.

## Part B · Your users’ data rights
Hook: India’s DPDP Rules were notified in November 2025 and phase in through May 2027; GDPR applies to any EU user. Meanwhile VibeKart logs every user’s phone number and OTP in plain text to a third-party log tool.

| Topic | What it does | Take care of |
|---|---|---|
| Data privacy (GDPR, India’s DPDP Act) | Laws on how you collect and use personal data. | Collect only what you need and say why. This is not legal advice; check with a lawyer for your case. |
| Keeping PII out of logs | Logs shouldn’t hold phone numbers, OTPs or emails. | Redact before logging. |
| Data retention and account deletion | Keep data only as long as needed; let users delete their account. | Anonymise what you must keep, such as invoices. |
| Data export | Users can download their own data. | Return only that user’s data. |
| Privacy policy and terms | Says what you collect and why. | It must match what the app really does. |
| Cookie consent | Ask before non-essential tracking. | Don’t fire analytics before consent. |

Learner prompt:
```
Find every place this app logs or sends personal data: phone, email, address, OTP and IP. Add a redaction step to the logger. Add a delete-my-account flow that removes personal data and anonymises orders we must keep for tax, and an export endpoint that returns only the user’s own data as JSON. Then list exactly what personal data we collect and where it goes, so I can write an honest privacy page.

To match our app:
- Use DELETE /api/me for deleting the account and GET /api/me/export for the export.
- Ask "Are you sure?" on the page. The DELETE route itself needs only the login, with no extra fields.
```

The consent banner is not in this prompt. Its prompt is in [PROMPTS.md](../../PROMPTS.md).

Lab steps:
- Break it: search your logs for phone numbers and OTPs; try to delete your account; watch analytics fire before consent.
- Fix it: use the prompt, add a consent banner that gates analytics, and write the privacy page from the list.

Lab check:
- Check it: npm run check:day11 (checks both parts).

**Check passes when:** Restored data matches the snapshot, deleted orders hidden but recoverable, bucket listing denied, signed URLs expire. No raw phone or OTP in logs, deletion removes personal data, export returns only the user’s data, no analytics before consent.

Review questions (yes/no, shown in the day page):
- Did the AI run any delete or drop command? (should be No)
- Do queries now skip rows that have deleted_at set?
- Are phone numbers and OTPs hidden in the logs?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 12 · APIs other people can use (REST API design & rate limiting)

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Truncate orders on your staging branch | `npm run attack:day11-truncate-staging` (only touches `STAGING_DATABASE_URL`; it refuses to run against your main database) |
| List the public bucket | `npm run attack:day11-list-bucket` |
| Guess another user's invoice URL | `npm run attack:day11-guess-invoice` |
| Search your logs for phone numbers and OTPs | `npm run attack:day11-pii-in-logs` |
| Try to delete your account | `npm run attack:day11-delete-account` |
| Watch analytics fire before consent | `npm run attack:day11-analytics-before-consent` |

**Before you start: make a fresh `staging` branch.** In Neon, go to **Branches → New branch**, name it `staging`, and choose your main branch as the parent (Neon may call it `main` or `production`), with its current data. Put its connection string (pooling off) in `STAGING_DATABASE_URL`. If you have an older `staging` branch, delete it and make a new one: an old copy can be empty. Wait a minute or two before you run the truncate script, so there is a moment to go back to.

**Restore:**

1. In Neon, create another **new branch**. This time choose **`staging`** as the parent, because that is the branch that lost its data.
2. Choose a past point in time: just **before** the time the truncate script printed, and after you made `staging`.
3. Put the new branch's connection string (pooling off) in `RESTORED_DATABASE_URL`.

Do this on the same day. Neon's free plan keeps only a few hours of history.

**Different from the video:** the video makes the recovery branch from `main`. The check passes that way too, because `staging` was a fresh copy of `main`. Restore from `staging` anyway: in a real accident, the database that lost its data is the one you have to bring back.

**Never give an AI agent your production database URL.** Let it write the runbook; you run the commands.

## What the check expects

- **Restore:** `.vibekart/day11-snapshot.json` (written by the truncate script) has the number of orders and a checksum. The database at `RESTORED_DATABASE_URL` must match both.
- **Soft delete:** the check places a pending order as the checker and calls `DELETE /api/orders/<id>`. Afterwards `GET /api/orders/<id>` is 404 (or 410), `/api/me/orders` doesn't list it, and the row still exists with a column whose name contains `deleted` set.
- **Bucket listing:** `GET /api/storage/list?bucket=public` (and `private`) returns no files to anyone, logged in or not.
- **Signed links:** `GET /api/files/invoice/1` as user A redirects (3xx `Location`) or answers `{ "url": "..." }` with a link on your own app. That link returns the PDF without a login now, and fails (4xx) after 5½ minutes. `/api/storage/public/invoices/4.pdf` no longer returns a PDF. **This item waits 5½ minutes.**
- **Logs:** after `POST /api/auth/send-otp`, nothing shipped to the log tool contains the phone number or the code.
- **Delete my account:** `DELETE /api/me` for a fresh test user with an address and an order. Afterwards the user row has no name, email or phone of theirs, the address is gone, and the order still exists.
- **Export:** `GET /api/me/export` as user A returns JSON with A's email and nothing of user B, the admin or the checker.
- **Consent:** a fresh headless browser opens the home page; no request goes to an analytics address before anyone clicks Accept.

## Stuck?

**Hint:** For signed links, sign `path + expiry` with an HMAC (`crypto.createHmac("sha256", secret)`), put both in the URL, and refuse the link if the signature doesn't match or the time has passed. Compare signatures with `crypto.timingSafeEqual`.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
