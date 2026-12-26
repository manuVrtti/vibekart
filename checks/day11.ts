// Day 11 · Protect your users' data (Backups & data privacy)
// Check passes when: Restored data matches the snapshot, deleted orders hidden but recoverable, bucket listing
// denied, signed URLs expire. No raw phone or OTP in logs, deletion removes personal data, export returns only
// the user's data, no analytics before consent.
import fs from "fs";
import pg from "pg";
import { fail, pass, type DayCheck } from "./lib/runner";
import { login, loginAs, request } from "./lib/http";
import { columnsOf, sql } from "./lib/db";
import { mockGet } from "./lib/mocks";
import { BASE_URL, isAllowedUrl } from "./lib/target";
import { openBrowser } from "./lib/browser";
import { addToCart, emptyCart, placeOrder, sleep } from "./lib/shop";

const SNAPSHOT_FILE = ".vibekart/day11-snapshot.json";
const SNAPSHOT_SQL = "SELECT count(*)::int AS count, coalesce(md5(string_agg(id::text || ':' || total::text, ',' ORDER BY id)), '') AS checksum FROM orders";
const EXPIRY_WAIT_MS = 330000; // 5 minutes 30 seconds
const ANALYTICS = /\/analytics|google-analytics\.com|googletagmanager\.com|plausible\.io|posthog|mixpanel|segment\.(io|com)|clarity\.ms|facebook\.net/i;
const stamp = Date.now();
const digits = (n: number) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, "0");

const check: DayCheck = {
  day: 11,
  title: "Protect your users' data",
  note: "Part A waits 5 minutes 30 seconds to test that signed links expire. This day takes about 6 minutes.",
  items: [
    {
      part: "A",
      title: "The restored database matches the snapshot taken before staging was wiped",
      hint: "Run npm run attack:day11-truncate-staging, restore staging to a moment before the wipe into a new Neon branch, and put its URL in RESTORED_DATABASE_URL.",
      async run() {
        const restored = process.env.RESTORED_DATABASE_URL;
        if (!process.env.STAGING_DATABASE_URL || !restored) return fail("Set STAGING_DATABASE_URL and RESTORED_DATABASE_URL in .env.local (see docs/days/day11.md).");
        if (!fs.existsSync(SNAPSHOT_FILE)) return fail("No snapshot yet. Run npm run attack:day11-truncate-staging first.");
        const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, "utf8"));
        const client = new pg.Client({ connectionString: restored });
        await client.connect();
        try {
          const { rows } = await client.query(SNAPSHOT_SQL);
          if (rows[0].count !== snapshot.count) return fail(`The restored database has ${rows[0].count} orders; the snapshot had ${snapshot.count}.`);
          return rows[0].checksum === snapshot.checksum ? pass() : fail("Same number of orders, but their contents differ from the snapshot.");
        } finally {
          await client.end();
        }
      },
    },
    {
      part: "A",
      title: "Deleting an order hides it from the app but keeps the row (deleted_at is set)",
      hint: "Add a deleted_at column, set it instead of deleting, and add deleted_at IS NULL to every order query.",
      async run() {
        const checker = await loginAs("checker");
        await emptyCart(checker);
        await addToCart(checker, 5);
        const placed = await placeOrder(checker, 3);
        await emptyCart(checker);
        const id = placed.json?.id;
        if (!id) return fail(`Placing a test order failed with status ${placed.status}.`);
        const removed = await request(`/api/orders/${id}`, { method: "DELETE", session: checker });
        if (removed.status >= 300) return fail(`DELETE /api/orders/${id} got status ${removed.status}.`);
        const one = await request(`/api/orders/${id}`, { session: checker });
        if (one.status !== 404 && one.status !== 410) return fail(`The deleted order still opens (status ${one.status}).`);
        const list = await request("/api/me/orders", { session: checker });
        if ((list.json?.orders ?? []).some((o: any) => o.id === id)) return fail("The deleted order is still in /api/me/orders.");
        const column = (await columnsOf("orders")).find((c) => c.includes("deleted"));
        const [row] = await sql(`SELECT ${column ? `"${column}"` : "NULL"} AS deleted FROM orders WHERE id = $1`, [id]);
        if (!row) return fail("The order row was erased from the database, so it can't be recovered.");
        if (!column) return fail("The orders table has no deleted_at column.");
        return row.deleted ? pass() : fail(`orders.${column} was not set for the deleted order.`);
      },
    },
    {
      part: "A",
      title: "Listing the files in a storage bucket is refused",
      hint: "Remove the bucket listing route or make it admin-only. Nobody should be able to list your users' files.",
      async run() {
        const a = await loginAs("userA");
        for (const [who, session] of [["Anyone", undefined], ["A customer", a]] as const) {
          for (const bucket of ["public", "private"]) {
            const reply = await request(`/api/storage/list?bucket=${bucket}`, { session });
            if (reply.status === 200 && reply.json?.files?.length) return fail(`${who} can list the ${bucket} bucket (${reply.json.files.length} files).`);
          }
        }
        return pass();
      },
    },
    {
      part: "A",
      title: "Invoices use signed links that work now and stop after 5 minutes; the old public path is closed",
      hint: "Keep invoices in the private bucket. /api/files/invoice/<id> checks the owner, then redirects to (or returns { url }) a link that expires in 5 minutes.",
      async run() {
        const a = await loginAs("userA");
        const reply = await request("/api/files/invoice/1", { session: a, redirect: "manual" });
        const link = reply.headers.get("location") ?? reply.json?.url ?? reply.json?.signedUrl;
        if (!link) return fail(`/api/files/invoice/1 returned status ${reply.status} with no signed link (it sent the file itself).`);
        const url = new URL(link, BASE_URL).toString();
        if (!isAllowedUrl(url)) return fail(`The signed link points to ${new URL(url).host}; the check only follows links to your own app.`);
        const now = await fetch(url);
        const body = Buffer.from(await now.arrayBuffer()).toString("latin1", 0, 5);
        if (now.status !== 200 || body !== "%PDF-") return fail(`The signed link didn't return the PDF (status ${now.status}).`);
        const guess = await request("/api/storage/public/invoices/4.pdf");
        if (guess.text.startsWith("%PDF-")) return fail("Anyone can still download /api/storage/public/invoices/4.pdf.");
        console.log("\x1b[90m      Waiting 5 min 30 s for the link to expire...\x1b[0m");
        await sleep(EXPIRY_WAIT_MS);
        const later = await fetch(url);
        return later.status >= 400 ? pass() : fail(`After 5½ minutes the link still works (status ${later.status}).`);
      },
    },
    {
      part: "B",
      title: "After an OTP is sent, the log tool holds no phone number or OTP",
      hint: "Redact phone numbers, emails and OTP codes in src/lib/logger.ts before a line is printed or shipped.",
      async run() {
        const since = new Date().toISOString();
        const phone = `9${digits(9)}`;
        const sent = await request("/api/auth/send-otp", { method: "POST", body: { phone } });
        if (sent.status >= 400) return fail(`Sending an OTP got status ${sent.status}.`);
        const sms = await mockGet(`/sms?to=${phone}`);
        const code = String(sms.messages?.at(-1)?.text ?? "").match(/\b(\d{4,8})\b/)?.[1];
        await sleep(1500); // log lines are shipped in the background
        const { lines } = await mockGet(`/logs?since=${encodeURIComponent(since)}`);
        const leaky = lines.map((l: any) => String(l.line)).find((l: string) => l.includes(phone) || (code && new RegExp(`\\b${code}\\b`).test(l)));
        return leaky ? fail(`The log tool received: "${leaky.slice(0, 90)}"`) : pass();
      },
    },
    {
      part: "B",
      title: "Deleting my account removes my personal data and keeps my order, anonymised",
      hint: "Add DELETE /api/me: erase or replace name, email, phone and addresses, and keep orders (without personal data) for tax records.",
      async run() {
        const email = `leaving${stamp}@vibekart.test`;
        const phone = `98${digits(8)}`;
        const signup = await request("/api/auth/signup", {
          method: "POST",
          body: { email, name: "Leela Leaving", password: "Leaving@123", phone, turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" },
          headers: { "cf-turnstile-response": "XXXX.DUMMY.TOKEN.XXXX" },
        });
        if (signup.status >= 300) return fail(`Signing up a test user got status ${signup.status}.`);
        const session = await login(email, "Leaving@123");
        const line1 = `${stamp} Farewell Street`;
        const address = await request("/api/addresses", {
          method: "POST",
          body: { name: "Leela Leaving", line1, city: "Pune", state: "Maharashtra", pincode: "411001", phone },
          session,
        });
        const addressId = address.json?.address?.id ?? address.json?.id;
        await addToCart(session, 5);
        const order = await placeOrder(session, addressId);
        const me = await request("/api/auth/me", { session });
        const userId = me.json?.user?.id ?? me.json?.id;
        if (!order.json?.id || !userId) return fail("Setting up the test user's order failed.");
        const removed = await request("/api/me", { method: "DELETE", session });
        if (removed.status === 404 || removed.status === 405) return fail("There is no DELETE /api/me route yet.");
        if (removed.status >= 300) return fail(`DELETE /api/me got status ${removed.status}.`);
        const [user] = await sql("SELECT * FROM users WHERE id = $1", [userId]);
        if (user && (user.email === email || user.name === "Leela Leaving" || user.phone === phone)) return fail("The users row still holds the name, email or phone.");
        const [{ count }] = await sql("SELECT count(*)::int AS count FROM addresses WHERE line1 = $1 OR phone = $2", [line1, phone]);
        if (count) return fail("The user's address is still saved.");
        const [kept] = await sql("SELECT id FROM orders WHERE id = $1", [order.json.id]);
        return kept ? pass() : fail("The order was deleted too. Keep it, without personal data, for tax records.");
      },
    },
    {
      part: "B",
      title: "Exporting my data returns only my own data",
      hint: "Add GET /api/me/export and build it only from queries filtered by the logged-in user's id.",
      async run() {
        const a = await loginAs("userA");
        const reply = await request("/api/me/export", { session: a });
        if (reply.status !== 200 || !reply.json) return fail(`GET /api/me/export got status ${reply.status}.`);
        if (!reply.text.includes("usera@vibekart.test")) return fail("The export doesn't contain user A's own email.");
        const others = ["userb@vibekart.test", "admin@vibekart.test", "checker@vibekart.test", "Bilal Khan", "9876500002"].filter((s) => reply.text.includes(s));
        return others.length ? fail(`The export contains other people's data: ${others.join(", ")}.`) : pass();
      },
    },
    {
      part: "B",
      title: "No analytics request is sent before the visitor agrees",
      hint: "Show a consent banner and start analytics only after the visitor clicks Accept. Before that, send nothing.",
      async run() {
        const since = new Date().toISOString();
        const browser = await openBrowser();
        const seen: string[] = [];
        try {
          const page = await browser.newPage();
          page.on("request", (r) => {
            if (ANALYTICS.test(r.url())) seen.push(r.url());
          });
          await page.goto(BASE_URL + "/", { waitUntil: "networkidle", timeout: 60000 });
          await page.waitForTimeout(1500);
        } finally {
          await browser.close();
        }
        const { visits } = await mockGet(`/analytics?since=${encodeURIComponent(since)}`);
        if (seen.length) return fail(`The home page called ${seen[0]} before any consent.`);
        return visits?.length ? fail("The analytics tool received a page view before any consent.") : pass();
      },
    },
  ],
};

export default check;
