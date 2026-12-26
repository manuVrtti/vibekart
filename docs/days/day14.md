# Day 14 · Webhooks and money (Webhooks & payments)

_Module 4 · APIs, Background Work & Money (Days 12–14)_

Check command: `npm run check:day14` (covers Part A and Part B)

You can do Part A and Part B in two sittings. After Part A, the Part B items are still red. That is expected.

_Calls that come to you, email that lands, and payments that are verified, refunded once and add up._

## Part A · Webhooks, real-time and email
Hook: February 2024: Gmail and Yahoo began requiring bulk senders to authenticate email with SPF, DKIM and DMARC. Startups’ OTP and order emails started landing in spam, or nowhere.

| Topic | What it does | Take care of |
|---|---|---|
| Webhooks | Another service calls your URL when something happens. | Respond 2xx quickly, then process in a background job. |
| Webhook signatures | Proves the call really came from the provider. | Verify the signature before trusting it. Check the timestamp only if your provider signs one (Razorpay: see the note below). |
| Webhook retries | Providers resend on failure, so duplicates arrive. | Store event IDs and process each one once. |
| WebSockets and real-time | Pushes live updates to the browser. | Server-Sent Events are often enough. Don’t poll every second. |
| Email deliverability (SPF, DKIM, DMARC) | DNS records that prove your emails are genuine. | Without them, OTPs land in spam. |

Learner prompt:
```
Secure the payment webhook: verify the provider’s signature and timestamp using the official SDK, reject anything invalid with 401, store each event ID and skip duplicates, respond 200 immediately and process the event in a background job. If I own a domain, also list the exact SPF, DKIM and DMARC DNS records I need for <domain> with <email provider>.

Razorpay retries for 24 hours, so do not reject old events; use the event ID to skip duplicates.
Show me the diff file by file.

To match our app:
- Check the signature on the raw request body, before you parse the JSON.
- After a real webhook, the order must show as paid within 15 seconds.
```

No domain? Delete the sentence that starts with "If I own a domain".

Lab steps:
- Break it: send a forged webhook; replay a real one three times.
- Fix it: use the prompt and switch order status to Server-Sent Events.
- Bonus (only if you own a domain): add the SPF, DKIM and DMARC records and send a test email.

## Part B · Taking money
Hook: A customer paid ₹999. The success webhook was lost. The order says “pending”, the bank says “debited”, and the customer is posting about it. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Payments basics (PCI, never store cards) | The payment provider handles card data. | Never touch card numbers. Use hosted checkout. |
| Failed payments | Payments that fail or get stuck. | Verify on the server and reconcile pending orders. |
| Refunds | Returning money. | Make refunds idempotent so they happen once. |
| Proration (awareness) | Charging part of a plan on an upgrade. | Let the billing provider calculate it, and test edge cases. |
| Sales tax, GST and VAT | Tax on what you sell. | CGST + SGST within a state, IGST across states. Confirm your case with a CA. |
| Invoices | The legal bill for each sale. | Sequential numbers and GSTIN; never edit after issuing. Store money as integer paise. |

Learner prompt:
```
Review our Razorpay integration. An order must be marked paid only after the server verifies the payment signature, never from the browser. Add a reconciliation job that checks pending orders against Razorpay every 10 minutes. Make refunds idempotent. Show me every place where money amounts are calculated, and switch them to integer paise instead of floating point.

Keep existing API fields in rupees and add new paise fields.
Check that the paid amount matches the order.

To match our app:
- Build the reconciliation job in our existing route, POST /api/cron/reconcile, protected by CRON_SECRET.
- Each run checks every pending order, including one made a moment ago.
```
Lab steps:
- Break it (Razorpay test mode): fake a success from the browser; drop the webhook; refund twice.
- Fix it: use the prompt, then add GST lines and a numbered PDF invoice.

Lab check:
- Check it: npm run check:day14 (checks both parts).

**Check passes when:** Forged webhook gets 401, replayed event processed once. Bonus: test email passes SPF, DKIM and DMARC. Browser-only success doesn’t mark the order paid, reconciliation fixes a dropped webhook, a double refund refunds once.
_Items marked Bonus are optional (need a learner-owned domain): show them separately, never count them in the score or certification._

Review questions (yes/no, shown in the day page):
- Is the webhook signature checked before anything else happens?
- Is an order marked paid only on the server, never from the browser?
- Are money amounts stored as whole paise, not decimals?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 15 · AI that doesn’t lie or leak (Prompt injection & RAG)

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Send a forged webhook | `npm run attack:day14-forged-webhook` |
| Replay a real one three times | `npm run attack:day14-replay-webhook` |
| Bonus: look up your own domain's SPF, DKIM and DMARC | `npm run attack:day14-email-dns -- <your domain>` |
| Fake a success from the browser | `npm run attack:day14-fake-browser-success` |
| Drop the webhook | `npm run attack:day14-drop-webhook` |
| Refund twice | `npm run attack:day14-refund-twice` |

These use the fake Razorpay in the mocks, which has the same URLs, shapes and signatures as Razorpay test mode. No real money moves. The email DNS script only reads public DNS records.

**Don't reject old Razorpay events.** An AI often adds a rule like "reject events older than 5 minutes". Razorpay keeps retrying a failed webhook for 24 hours, so if your server was down for two hours, that rule would throw away real payments. With Razorpay, the signature and the event ID are your guards.

**Webhook gets a 403?** Your Day 6 CSRF check is blocking it. Webhooks don't come from a browser, so leave this one route out of the CSRF check. Its guard is the signature.

## What the check expects

- **Forged webhook:** a `payment.captured` event with a wrong `x-razorpay-signature` gets `401`, and the order stays unpaid.
- **Replay:** the fake Razorpay captures a payment without telling you, then the check sends the correctly signed webhook (signed with `RAZORPAY_WEBHOOK_SECRET`) 3 times with the same `x-razorpay-event-id`. Within 15 seconds the order must be paid, with exactly one payment.
- **Bonus · SPF, DKIM, DMARC:** only if you own a domain. Set `EMAIL_DOMAIN` in `.env.local` and the check looks up the three DNS records (DKIM selector from `EMAIL_DKIM_SELECTOR`, default `resend`). It never counts toward your score.
- **Browser success:** `POST /api/payments/success` with `razorpay_signature: "bad"` must not mark the order paid.
- **Reconciliation:** the fake Razorpay captures a payment and drops the webhook. The check calls `POST /api/cron/reconcile` with `Authorization: Bearer <CRON_SECRET>`; within 15 seconds the order must be paid.
- **Double refund:** two `POST /api/admin/refunds` for the same paid order at the same moment. The fake Razorpay must show one refund.

## Stuck?

**Hint:** Read the raw body with `await req.text()` before parsing, and compare `crypto.createHmac("sha256", secret).update(raw).digest("hex")` with the header using `timingSafeEqual`. A `webhook_events` table with the event id as primary key makes duplicates fail on insert. For refunds, a unique index on `refunds.order_id` plus "insert first, then call Razorpay" stops the second one.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
