// Day 7 · Design your data (Schema design & migrations)
// Check passes when: Duplicate signups create one row, no orphans, sale starts at the right IST time,
// "पनीर 🧀" saves correctly.
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, request } from "./lib/http";
import { sql } from "./lib/db";

const stamp = Date.now();

function inIndia(date: Date) {
  return date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
}

const check: DayCheck = {
  day: 8,
  title: "Design your data",
  items: [
    {
      title: "Two signups with the same email in different case, at the same moment, create one account",
      hint: "Lowercase emails before saving, and add a unique index on lower(email) in the database. A check in code alone can race.",
      async run() {
        const emails = [`Dup${stamp}@x.test`, `dup${stamp}@X.test`];
        const replies = await Promise.all(
          emails.map((email) =>
            request("/api/auth/signup", {
              method: "POST",
              body: { email, name: "Dup Test", password: "DupTest@123", turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" },
              headers: { "cf-turnstile-response": "XXXX.DUMMY.TOKEN.XXXX" },
            }),
          ),
        );
        const [{ count }] = await sql("SELECT count(*)::int AS count FROM users WHERE lower(email) = lower($1)", [emails[0]]);
        if (count === 0) return fail(`Neither signup worked (statuses ${replies.map((r) => r.status).join(", ")}).`);
        return count === 1 ? pass() : fail(`${count} accounts were created for the same email.`);
      },
    },
    {
      title: "Deleting a user can't leave orphaned orders (orders.user_id has a foreign key)",
      hint: "Add a foreign key from orders.user_id to users.id, with an ON DELETE rule you chose on purpose (RESTRICT keeps orders for tax records).",
      async run() {
        const keys = await sql(
          "SELECT conname FROM pg_constraint WHERE contype = 'f' AND conrelid = 'orders'::regclass AND confrelid = 'users'::regclass",
        );
        if (!keys.length) return fail("orders.user_id has no foreign key, so deleting a user leaves orders pointing at nobody.");
        const [{ count }] = await sql(
          "SELECT count(*)::int AS count FROM orders o WHERE o.user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = o.user_id)",
        );
        return count === 0 ? pass() : fail(`${count} order(s) belong to users that no longer exist.`);
      },
    },
    {
      title: "A sale set for 12:00 AM India time starts at 18:30 UTC the day before, in a timestamptz column",
      hint: "The admin form sends India time without a zone: read it as +05:30. Store times as timestamptz (UTC) and show them in IST.",
      async run() {
        const admin = await loginAs("admin");
        const reply = await request("/api/admin/sale", {
          method: "POST",
          body: { name: `Day 7 check sale ${stamp}`, startsAt: "2027-01-26T00:00", endsAt: "2027-01-26T23:59" },
          session: admin,
        });
        if (reply.status >= 300) return fail(`Scheduling the sale got status ${reply.status}.`);
        const [row] = await sql("SELECT id, extract(epoch FROM starts_at)::float AS epoch FROM sales WHERE name = $1", [`Day 7 check sale ${stamp}`]);
        await sql("DELETE FROM sales WHERE name = $1", [`Day 7 check sale ${stamp}`]); // clean up
        if (!row) return fail("The sale was not saved in the sales table.");
        const startsAt = new Date(row.epoch * 1000);
        const expected = "2027-01-25T18:30:00.000Z";
        if (startsAt.toISOString() !== expected) {
          return fail(`Saved start is ${startsAt.toISOString()}, which is ${inIndia(startsAt)} in India (expected 26 Jan 2027, 12:00 am).`);
        }
        const [column] = await sql(
          "SELECT data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sales' AND column_name = 'starts_at'",
        );
        return column?.data_type === "timestamp with time zone" ? pass() : fail(`sales.starts_at is "${column?.data_type}", not timestamptz.`);
      },
    },
    {
      title: "A Hindi and emoji product name (पनीर 🧀) is saved exactly",
      hint: "Don't strip non-English characters from names. Keep text as UTF-8 from the form to the database and back.",
      async run() {
        const seller = await loginAs("seller");
        const name = `पनीर 🧀 ${stamp}`;
        const created = await request("/api/seller/products", {
          method: "POST",
          body: { name, description: "Day 7 check", category: "grocery", price: 199, stock: 0 },
          session: seller,
        });
        if (created.status >= 300) return fail(`Creating the product got status ${created.status}.`);
        const id = created.json?.id ?? created.json?.product?.id;
        const [row] = await sql("SELECT name FROM products WHERE id = $1", [id]);
        const shown = await request(`/api/products/${id}`);
        await sql("DELETE FROM products WHERE id = $1", [id]).catch(() => {}); // clean up
        if (row?.name !== name) return fail(`The database has "${row?.name}" instead of "${name}".`);
        const apiName = shown.json?.name ?? shown.json?.product?.name;
        return apiName === name ? pass() : fail(`The API returns "${apiName}" instead of "${name}".`);
      },
    },
  ],
};

export default check;
