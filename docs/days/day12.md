# Day 12 · APIs other people can use (REST API design & rate limiting)

_Module 4 · APIs, Background Work & Money (Days 12–14)_

Check command: `npm run check:day12`

_Predictable resources and errors, versions that don’t break clients, and a front door with limits._

Hook: You give your API to a partner app. Next week you rename one field. Their app breaks for two lakh users on a Friday night. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| REST API design | Predictable URLs and methods for resources. | Nouns for resources, the right methods and status codes. |
| Error handling | One consistent error format. | No stack traces to users. Include a request ID. |
| API versioning | /v1 and /v2 so old clients keep working. | Never rename or remove a field in place. |
| API documentation | An OpenAPI spec and a docs page. | Generate it from the code or test it against real responses. |
| Rate limiting | Caps requests per user or key. | Return 429 with Retry-After. |
| API gateways (awareness) | One front door for auth, limits and routing. | Useful once you have several services. |
| Reverse proxies (awareness) | A server in front of your app, such as Nginx or Cloudflare. | Handles TLS, caching and limits. |

Learner prompt:
```
Standardise this API. Every error should return { error: { code, message, requestId } } with the right status code and no stack traces. Move the current routes under /v1 without changing their response shape. Add per-API-key rate limits that return 429 with Retry-After. Generate an OpenAPI spec from the routes and point out any endpoint whose real response doesn’t match it.

Only move the partner API to /api/v1. Keep the website's own routes where they are.
Update every page that shows an error to read error.message.

To match our app:
- Allow 60 requests a minute for each key, and count them in the database. The partner list becomes GET /api/v1/products.
```
Lab steps:
- Break it: send bad data and read the stack traces; flood with the partner key; run the field-rename migration and break the v1 client.
- Fix it: use the prompt and publish the docs page.
- Check it: npm run check:day12.

**Check passes when:** Errors match the format with no stack traces, v1 keeps its old shape, partner flood gets 429 while normal users are fine.

Review questions (yes/no, shown in the day page):
- Do error responses show no stack trace?
- Was any existing response field renamed? (should be No)
- Does a rate-limited request return 429 with Retry-After?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 13 · Work in the background (Queues & cron jobs)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Send bad data and read the stack traces | `npm run attack:day12-bad-data` |
| Flood with the partner key | `npm run attack:day12-partner-flood` |
| Run the field-rename migration and break the v1 client | `npm run attack:day12-field-rename` |

The field-rename script is a simulation: it takes the real partner response, renames `mrp` to `list_price` the way the migration would, and runs a tiny partner app against it. Your database is not changed.

Partner keys (fake, in `prisma/seed.ts`): `vk_partner_3f9a1c7e5b2d4a60` ("ShopNow Partner App") and `vk_partner_9b4e2d7c1a8f6035` ("Load Test Partner", used only for floods). Send them in the `x-api-key` header.

## What the check expects

- **Errors:** bad input to `POST /api/products/abc/reviews`, `GET /api/orders/abc`, `POST /api/cart` (`productId: "abc"`, `qty: 0`) and `POST /api/addresses` (`pincode: "abc"`) each gets a 4xx answer shaped `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`, with no stack trace or file path.
- **v1 shape:** `GET /api/v1/products` with the ShopNow key returns products with exactly these fields: `category, createdAt, description, id, imageUrl, mrp, name, price, sellerId, stock, updatedAt`. Only the partner API moves to `/api/v1`; leave the routes the website uses where they are, so earlier checks keep working.
- **Rate limit:** 150 requests at once with the Load Test key must include at least one `429` with a `Retry-After` header, while 5 normal `GET /api/products` requests at the same time all get `200`.

**Not in the check: the website's error messages.** Errors used to be text and are now an object, so a page that shows one can crash with "Objects are not valid as a React child". Open `/orders/abc`: you should see a message, not a crash. Pick one fix: turn the error object into its message once, inside `api()` in `src/lib/api-client.ts`, or make every page read `error.message`. Don't do both. The login, signup and forgot-password pages don't use `api()`, so fix those separately.

## Stuck?

**Hint:** Write one `apiError(code, message, status)` helper and one wrapper that catches everything else, logs the stack on the server, and returns `{ error: { code: "internal", message: "Something went wrong", requestId } }`. For `/v1`, pick the fields explicitly (`select`) instead of returning database rows. Count requests per API key per minute (a table or Upstash) and return 429 when over.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
