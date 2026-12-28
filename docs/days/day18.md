# Day 18 · Fast server, ready for a spike (Caching & horizontal scaling)

_Module 6 · Performance, Scale & Polish (Days 17–18)_

Check command: `npm run check:day18` (covers Part A and Part B)

You can do Part A and Part B in two sittings. After Part A, the Part B items are still red. That is expected.

_Cache what’s read often, find what’s slow, then add servers safely when the crowd arrives._

## Part A · Fast on the server
Hook: During a sale, the product page hits the database 2,000 times a second for a price that changes once a day. And the server restarts every three hours: “out of memory”. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Caching | Keeps frequently read data in memory or Redis. | Cache reads that rarely change. |
| Cache invalidation | Clearing stale cache when data changes. | Invalidate on update, and set a TTL anyway. |
| Profiling | Measuring where the time goes. | Measure before you optimise. |
| Memory leaks | Memory that grows until the server crashes. | Look for global arrays and maps that only grow, and listeners never removed. |
| Load testing | Simulating many users at once. | Only against your own app. Use the built-in load script (npm run load); nothing extra to install. |
| Serverless cold starts and limits | Delay when a function wakes up; time and memory caps. | Keep bundles small and know your platform’s timeout. |

Learner prompt:
```
Profile <route> under load and show me where the time goes. Cache product reads in <Redis or in-memory> with a 5-minute TTL, and invalidate the cache whenever a product is updated. Look for memory leaks: global collections that only grow, intervals or listeners that are never cleared. Use the load script (npm run load) to send 200 users at once to <route>, and show me the before and after results.

Never use the cache to decide stock at checkout.

To match our app:
- After a price change, GET /api/products/<id> must show the new price within 5 seconds.
```

Replace `<route>` with `GET /api/products/1`, and `<Redis or in-memory>` with `in-memory for now`.

Lab steps:
- Break it: run npm run load; hit the leaking endpoint; change a price and see the old one.
- Fix it: use the prompt; take a heap snapshot to confirm the leak is gone.

## Part B · Surviving a spike
Hook: VibeKart is featured on a TV show. 40× traffic in five minutes. One server, sessions in memory, and every deploy kills orders in progress. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Horizontal vs vertical scaling | More servers vs a bigger server. | More servers only works if the app is stateless. |
| Stateless services | No user data kept in one server’s memory or disk. | Sessions and uploads go to shared stores. |
| Load balancing | Spreads traffic across servers. | Use health checks so dead servers get no traffic. |
| Autoscaling | Adds servers automatically. | Scale on the right signal, and set a maximum to cap cost. |
| Graceful shutdown | Finish in-flight requests before stopping. | Handle SIGTERM. |
| Eventual consistency (awareness) | Some data updates everywhere a little later. | Decide which screens can be slightly out of date. |

Learner prompt:
```
Make this app safe to run on several instances. Find everything stored in server memory or on local disk (sessions, uploads, caches, rate-limit counters) and move it to <Redis, object storage or the database>. Add a SIGTERM handler that stops accepting new requests, finishes in-flight ones within 25 seconds, then exits. Then I’ll test it with npm run two-servers, which runs two copies of the app behind a simple load balancer.

Keep the limits and cache times the same.

To match our app:
- In src/instrumentation.ts, remove the line that stops the server at once. Next.js already finishes running requests.
```

Replace `<Redis, object storage or the database>` with `the database`, or with `Upstash Redis` if you made a free account.

Lab steps:
- Break it: run npm run two-servers (two copies of the app behind a load balancer); log in and get logged out; send SIGTERM during an order.
- Fix it: use the prompt and repeat both tests.

Lab check:
- Check it: npm run check:day18 (checks both parts).

**Check passes when:** Price changes show within seconds, memory stays flat over a 10-minute run, p95 under target, load-test result saved in the repo. Sessions survive across instances, an order in progress completes after SIGTERM, a 20× spike test keeps errors under 1%.

Review questions (yes/no, shown in the day page):
- Is anything that should be shared (sessions, counters) still kept in server memory? (should be No)
- Is the cache cleared when a product is updated?
- Is there a SIGTERM handler that finishes in-flight requests?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 19 · Test it, ship it safely (CI/CD & feature flags)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Run the load test | `npm run load` |
| Hit the leaking endpoint and watch memory | `npm run attack:day18-leak` |
| Change a price and see the old one | `npm run attack:day18-stale-price` |
| Run two copies behind a load balancer | `npm run two-servers` |
| Send SIGTERM during an order | `npm run attack:day18-sigterm` |

`npm run load` builds the app, starts a production copy on port 3150 and sends 200 users at `/api/products/1` for 10 minutes, each sending about one request a second (like real shoppers). It saves the result (requests, errors, p50, p95 and memory) in `load-results/`. Try a short run first: `npm run load -- --users 50 --minutes 1`. Other routes: `npm run load -- --route "/api/products?page=2"`. To find your breaking point, remove the pacing: `npm run load -- --rate 0`.

`npm run two-servers` runs copies on ports 3001 and 3002 behind a round-robin load balancer on http://localhost:3000. Stop your dev server first. Type `term 1` or `term 2` in that window to send SIGTERM to one copy.

**Plan your time:** the full `npm run load` takes 10 minutes, plus the build. Do the 1-minute run first, and start the full one when you can leave the laptop alone.

## What the check expects

- **Part A · Fresh prices:** a seller changes the price of product 13; `/api/products/13` shows the new price within 5 seconds.
- **Part A · Memory:** in the newest file in `load-results/`, the run lasted 10 minutes or more and the heap grew 20% or less.
- **Part A · Speed:** in that file, 200 users or more at one request a second each (or faster), p95 under 1,000 ms and under 1% errors.
- **Part A · Saved:** that file is committed (`git add load-results/` and commit).
- **Part B · Sessions:** the check starts its own two copies (ports 3201 and 3202 behind 3200). A login on one copy works on both: 6 requests to `/api/auth/me`, all logged in.
- **Part B · Spike:** 10 logged-in shoppers, then 200 for 30 seconds, on `/api/cart`. Under 1% errors.
- **Part B · SIGTERM:** an order is placed (the fake payment provider is made slow), and its copy gets SIGTERM 2 seconds in. The order must still answer `2xx` and be in the database.

The check doesn't run the 10-minute load test itself: it reads your saved result.

## Stuck?

**Hint:** Cache product reads with a TTL and delete the cached product in the seller's update route. For the leak, look for module-level arrays and maps that only ever grow, especially ones that keep whole request headers. For SIGTERM, look in `src/instrumentation.ts`: something exits the process straight away. Next.js already finishes running requests on SIGTERM if you let it.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
