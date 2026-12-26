# Day 10 · Two people, one item (Transactions & race conditions)

_Module 3 · Data & Secrets (Days 7–11)_

Check command: `npm run check:day10`

_Correct results when many requests touch the same row at the same time._

Hook: Last phone in stock. 500 people tap Buy at once. Stock: −37. And a buyer who tapped Pay twice was charged twice. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Concurrency | Many requests happening at the same time. | Test with many parallel requests, not one click. |
| Race conditions | The result depends on which request arrives first. | Read-then-write in two separate steps is the usual bug. |
| Transactions and ACID | Groups steps so they all happen or none do. | Wrap stock, order and payment record in one transaction. |
| Row locking, optimistic locking and deadlocks | Ways to stop two writers clashing. | Use atomic updates or SELECT … FOR UPDATE, and always lock in the same order. |
| Idempotency | Sending the same request twice has the effect of once. | Use an idempotency key on payments and orders. |

Learner prompt:
```
Make checkout safe under concurrency. Wrap the stock check, stock decrement and order creation in one transaction, using an atomic update (stock = stock - 1 WHERE stock > 0) so stock can never go negative. Add an Idempotency-Key header on POST /orders, backed by a table, so retries return the first result. Write a test that fires 500 parallel purchases at 1 item in stock.

If the payment provider fails, leave no order and put the stock back.
Make the checkout page send one key per checkout and disable the button after the first tap.

To match our app:
- The same key from two different users must never clash.
```
Lab steps:
- Break it: run the 500-buyers script and the triple-submit script.
- Fix it: use the prompt and run both scripts again.
- Check it: npm run check:day10.

**Check passes when:** Stock never below zero, three identical requests with one key create one order, a failure mid-checkout leaves no half order.

Review questions (yes/no, shown in the day page):
- Are the stock check, stock update and order creation inside one transaction?
- Does POST /orders read an Idempotency-Key?
- Did the AI add the 500-buyers test?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 11 · Protect your users’ data (Backups & data privacy)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Run the 500-buyers script | `npm run attack:day10-500-buyers` |
| Run the triple-submit script | `npm run attack:day10-triple-submit` |

Both scripts use the `checker@vibekart.test` account and put the stock back when they finish.

## What the check expects

- **Last item:** the check sets the stock of product 11 to 1, puts it in the checker's cart and sends 500 `POST /api/orders` at once (each with its own `Idempotency-Key`). Stock must stay at 0 or more and exactly one order must be created.
- **Idempotency:** three `POST /api/orders` at the same moment with the same `Idempotency-Key` header create one order. Two keys from different users must never clash.
- **Half orders:** the fake Razorpay is switched to fail order creation. `POST /api/orders` must answer with an error, leave no new order row, and leave the stock as it was.

**Not in the check: the checkout page itself.** The check sends its own keys, so it can be green while the real page still sends none. Open `/checkout` and tap the pay button three times quickly. You should get one order. If you get three, make `src/app/checkout/page.tsx` create one key per checkout, send it on every tap, and disable the button after the first tap.

## Stuck?

**Hint:** In Prisma, `updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } })` returns `{ count }`. If `count` is 0, someone else got the item first: throw, and `prisma.$transaction` rolls everything back. For idempotency, insert the key row first; a unique-constraint error means "already seen".

**Still stuck?** A fix walkthrough video for this day is available in the course app.
