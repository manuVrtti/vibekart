# Day 5 · Who can see what (Authorization: IDOR & RLS)

_Module 2 · Security (Days 4–6)_

Check command: `npm run check:day5`

_Logged in is not the same as allowed. Checking every request, and letting the database enforce it._

Hook: 2025: a researcher found that many apps made with a popular AI app builder exposed their users’ data because row-level security was missing on the database. It was logged as CVE-2025-48757.

| Topic | What it does | Take care of |
|---|---|---|
| Authorization | Decides what a logged-in user is allowed to do. | Check it on every request, on the server. |
| IDOR | Changing an ID in a URL or request to see someone else’s data. | Every query filters by the current user. Never trust the ID that was sent. |
| Row-level security | Database rules that only return a user’s own rows. | On Supabase or Firebase, turn it on for every table before launch. |
| Role-based access control | Permissions by role: customer, seller, admin. | Hiding the admin button is not protection. Check the role on the server. |
| Multi-tenancy | Many customers or companies share one app safely. | Every query is scoped by tenant ID. |
| Principle of least privilege | Each user, key and service gets only what it needs. | Never use the admin or service key in app code. |
| API keys | Keys for partners and other apps calling yours. | Scoped, revocable and stored hashed. |

Learner prompt:
```
List every API route and database query in this app. For each, tell me who should be allowed to call it, and whether the code actually checks that the record belongs to the logged-in user (or their company). Add the missing ownership and role checks on the server, and write row-level security policies for every table so users can only read and change their own rows. Return 404 for records that aren’t theirs.

To match our app:
- Customers get 403 on every /api/admin route.
- Our data API runs as the database role vibekart_anon and passes the user's ID in request.user_id. Write the policies for that role.
```
Lab steps:
- Break it: log in as user A and open user B’s order by changing the ID; query the database with the public key; call the admin API as a customer.
- Fix it: use the prompt, then repeat all three attacks.
- Check it: npm run check:day5.

**Check passes when:** Cross-user requests return 403 or 404 on every endpoint, the public key returns only the user’s own rows, customers get 403 on admin routes.

Review questions (yes/no, shown in the day page):
- Does every query for orders and profiles now include the logged-in user’s ID?
- Is the admin or service key used anywhere in app code? (should be No)
- Do admin routes check the role on the server, not just hide a button?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 6 · Never trust input (Injection, XSS & CSRF)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Open user B's order as user A | `npm run attack:day05-idor` |
| Query the database with the public key | `npm run attack:day05-public-key` |
| Call the admin API as a customer | `npm run attack:day05-admin-as-customer` |

**About the public key:** VibeKart's pages read some data through a small Supabase-style data API (`/api/data/<table>`) using `NEXT_PUBLIC_DATA_KEY`. The key is public on purpose, just like a Supabase anon key. The route runs every query as a restricted database role, `vibekart_anon`, and tells the database who is asking with `set_config('request.user_id', ...)`. What's missing is row-level security.

## What the check expects

- Logged in as user A, these all get **403 or 404**: `GET /api/orders/4`, `GET /api/files/invoice/4`, `PATCH /api/addresses/2` and `DELETE` of a review that user B just wrote. (Order 4 and address 2 belong to user B.)
- With the public key, `/api/data/orders`, `/api/data/addresses` and `/api/data/users` return only user A's rows when user A is logged in, and no orders at all when nobody is logged in.
- User A (a customer) gets **403** from `GET /api/admin/orders`, `GET /api/admin/users`, `POST /api/admin/refunds`, `POST /api/admin/sale` and `PUT /api/admin/settings`.

## Stuck?

**Hint:** For row-level security, write a Prisma migration with raw SQL: `ALTER TABLE orders ENABLE ROW LEVEL SECURITY;` and a policy such as `CREATE POLICY own_orders ON orders FOR SELECT TO vibekart_anon USING (user_id = nullif(current_setting('request.user_id', true), '')::int);`. Do the same for every table the data API can read (`users` uses `id`). For the admin routes, one small helper like `requireAdmin(req)` used in every route keeps it simple.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
