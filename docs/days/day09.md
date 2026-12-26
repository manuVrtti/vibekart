# Day 9 · Fast queries (Indexing & query performance)

_Module 3 · Data & Secrets (Days 7–11)_

Check command: `npm run check:day9`

_Measure first, then index, batch, paginate and pool. Replicas and sharding only when you need them._

Hook: VibeKart’s home page takes 9 seconds with 50,000 products. The AI’s answer: “upgrade the server”.

| Topic | What it does | Take care of |
|---|---|---|
| Database indexing | Lets the database find rows without scanning everything. | Add indexes where EXPLAIN shows a slow scan, not everywhere. |
| N+1 queries | One query for each item in a list. | Fetch in one joined or batched query. |
| Pagination | Returns results one page at a time. | Cap the page size. Prefer cursor pagination for big lists. |
| Connection pooling | Reuses database connections. | Serverless apps need the pooled connection string. |
| Full-text search | Fast word search inside the database. | Use Postgres full-text search instead of LIKE ‘%x%’. |
| Read replicas (awareness) | Read-only copies of the database. | Only when reads truly outgrow one database. Replicas lag. |
| Sharding (awareness) | Splitting data across several databases. | Almost never needed at startup scale. |

Learner prompt:
```
This page is slow: <route>. Count how many database queries it runs and show me the EXPLAIN output for the slowest ones. Fix N+1 queries by batching or joining, add only the indexes EXPLAIN shows are needed, add cursor pagination with a maximum page size of 50, and switch to the pooled connection string. Show before and after timings.

To match our app:
- Keep ?page= working too.
```

Replace `<route>` with `GET /api/products`. Then use the search prompt in [PROMPTS.md](../../PROMPTS.md).

Lab steps:
- Break it: load-test /products, count queries per page, open 300 connections until “too many connections”.
- Fix it: use the prompt, then write two lines on when you would add a read replica.
- Check it: npm run check:day9.

**Check passes when:** p95 under target on 50,000 rows, queries per request under the limit, page size capped, 300 requests with no connection errors.

Review questions (yes/no, shown in the day page):
- Did the AI show before-and-after timings?
- Did it add only a few indexes, each tied to a slow query?
- Is the page size capped at 50?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 10 · Two people, one item (Transactions & race conditions)

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Load-test /products | `npm run attack:day09-load-products` |
| Count queries per page | `npm run attack:day09-count-queries` |
| Open 300 connections until "too many connections" | `npm run attack:day09-too-many-connections` |

**EXPLAIN:** run `EXPLAIN ANALYZE <query>` in Neon's SQL editor (or `npx prisma studio` and copy the query from the dev server log). "Seq Scan" on a big table is the sign you need an index; "Index Scan" means one is being used.

**Pooled connection:** on Vercel, set `DATABASE_URL` to the **pooled** Neon string (host contains `-pooler`) and keep the direct string in `DIRECT_URL` for migrations.

## What the check expects

- **p95:** 100 requests to `GET /api/products?page=N` (pages 1 to 2000), 10 at a time. The 95th slowest must be under 800 ms. Keep `?page=` working even if you add cursors.
- **Queries per request:** at most 5, counted with Postgres's own counter (`pg_stat_database.xact_commit`) around 10 requests. This takes about 25 seconds because Postgres publishes the counter every ~10 seconds.
- **Page size:** `GET /api/products?limit=1000` returns 50 products or fewer, in `products` (or `items`).
- **Connections:** 300 requests at the same moment, with no 5xx answers.

## Stuck?

**Hint:** `new PrismaClient()` opens a new pool of connections. Make one client in `src/lib/db.ts` and import it everywhere. For the seller names, use `include: { seller: { select: { storeName: true } } }` instead of a loop.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
