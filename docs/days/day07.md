# Day 7 · Design your data (Schema design & migrations)

_Module 3 · Data & Secrets (Days 7–11)_

Check command: `npm run check:day7`

_A schema the database can protect, changes you can roll back, and dates and text that don’t break._

Hook: A midnight sale was set for 12:00 AM. It started at 5:30 AM because the server ran on UTC. The same week: orders pointing to deleted users, and two accounts with the same email. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Database normalization | Store each fact once. | Duplicated data drifts out of sync. |
| Foreign keys | Links between tables that the database enforces. | Choose ON DELETE rules on purpose. |
| Unique constraints | The database refuses duplicates, such as the same email twice. | Enforce it in the database, not only in code. Lowercase emails first. |
| SQL vs NoSQL vs graph (RushDB lab) (awareness) | Different ways to store data. | Default to Postgres unless you have a clear reason not to. |
| Database migrations | Versioned scripts that change the schema. | Never edit the production schema by hand. |
| Migration rollbacks | Undoing a migration safely. | Write the down step. Rename in two steps (expand, then contract). |
| Time zones | Storing times correctly across zones. | Store UTC (timestamptz); show IST to users. |
| Character encoding | How text such as हिंदी and emoji are saved. | UTF-8 everywhere. |

Learner prompt:
```
Review this schema. Point out duplicated data, missing foreign keys, missing unique constraints, and time columns without a time zone. Then write migrations, each with an up and a down step, that add foreign keys with sensible ON DELETE rules, a unique index on lower(email), and convert times to timestamptz. Don’t drop any data, and explain each migration in one line.

To match our app:
- Treat the existing times as UTC when you convert them.
```
Lab steps:
- Break it: run the duplicate-signup script, delete a user and find orphaned orders, start the sale timer, save a Hindi product name.
- Fix it: use the prompt; run the migrations up and down on a fresh database. Optional: load the catalogue into RushDB as a graph and compare.
- Check it: npm run check:day7.

**Check passes when:** Duplicate signups create one row, no orphans, sale starts at the right IST time, “पनीर 🧀” saves correctly.

Review questions (yes/no, shown in the day page):
- Does each migration have both an up and a down step?
- Does any migration drop a table or column? (should be No)
- Are time columns now stored with a time zone (timestamptz)?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 8 · Secrets, uploads and packages (Encryption & supply-chain security)

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Run the duplicate-signup script | `npm run attack:day07-duplicate-signup` |
| Delete a user and find orphaned orders | `npm run attack:day07-orphan-orders` (runs in a transaction and rolls back, so nothing is really deleted) |
| Start the sale timer | `npm run attack:day07-sale-timer` |
| Save a Hindi product name | `npm run attack:day07-hindi-name` |

**Up and down migrations with Prisma:** Prisma writes the "up" step (`migration.sql`) but has no "down" step. Write your own `down.sql` next to it in the same migration folder, and run it by hand when you need to roll back:

```
npx prisma db execute --file prisma/migrations/<folder>/down.sql
npx prisma migrate resolve --rolled-back <folder>
```

Try both directions on a fresh database (a new Neon branch), never on your main one.

**Time zones:** changing a column from `timestamp` to `timestamptz` makes Postgres guess the old values' time zone from the session setting. Say it yourself: `ALTER COLUMN starts_at TYPE timestamptz USING starts_at AT TIME ZONE 'UTC'`. Prisma calls this `@db.Timestamptz(3)`.

**RushDB (optional):** loading the catalogue into RushDB is part of the lab only; the check doesn't need it.

## What the check expects

- **Duplicate signups:** two signups at the same moment, `DupNNN@x.test` and `dupNNN@X.test`, leave exactly one row where `lower(email)` matches. Lowercase emails at signup *and* login.
- **Orphans:** `orders.user_id` has a foreign key to `users`, and no order points to a user that doesn't exist.
- **Sale time:** the admin form sends `startsAt: "2027-01-26T00:00"` (India time, no zone) to `POST /api/admin/sale`. The `sales.starts_at` column must be `timestamptz` holding `2027-01-25T18:30:00Z`.
- **Hindi and emoji:** the seller creates a product named `पनीर 🧀 <number>`; the database and `GET /api/products/<id>` return exactly that name.

## Stuck?

**Times shifted by 5½ hours after the change?** Your database session isn't in UTC (Neon is; a local Postgres in India often isn't), and Prisma sends times without a zone. Run `ALTER DATABASE <your db> SET timezone TO 'UTC'` once.

**Hint:** If the unique index fails to build, you already have duplicate emails. Find them with `SELECT lower(email), count(*) FROM users GROUP BY 1 HAVING count(*) > 1`, decide which account to keep, and merge them before adding the index. Same for foreign keys: find orphan rows first and fix them (re-running `npm run db:seed` puts the sample users back).

**Still stuck?** A fix walkthrough video for this day is available in the course app.
