// Day 5 · Who can see what (Authorization: IDOR & RLS)
// Check passes when: Cross-user requests return 403 or 404 on every endpoint, the public key returns
// only the user's own rows, customers get 403 on admin routes.
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, request, type Session } from "./lib/http";

// Seeded data (prisma/seed.ts): user A is id 3; user B (id 4) owns order 4 and address 2.
const USER_A = 3;
const B_ORDER = 4;
const B_ADDRESS = 2;
const DATA_KEY = process.env.NEXT_PUBLIC_DATA_KEY ?? "";

const ownerOf = (row: any) => row.user_id ?? row.userId;

async function dataApi(table: string, session?: Session) {
  return request(`/api/data/${table}`, { session, headers: { apikey: DATA_KEY } });
}

const check: DayCheck = {
  day: 5,
  title: "Who can see what",
  items: [
    {
      title: "User A gets 403 or 404 for user B's order, invoice, address and review",
      hint: "Every query must filter by the logged-in user, e.g. findFirst({ where: { id, userId: user.id } }). Return 404 if it isn't theirs.",
      async run() {
        const a = await loginAs("userA");
        const b = await loginAs("userB");
        // B writes a review that A then tries to delete.
        const review = await request("/api/products/12/reviews", { method: "POST", body: { rating: 4, body: "Day 5 check review" }, session: b });
        const attempts: [string, Promise<{ status: number }>][] = [
          [`GET /api/orders/${B_ORDER}`, request(`/api/orders/${B_ORDER}`, { session: a })],
          [`GET /api/files/invoice/${B_ORDER}`, request(`/api/files/invoice/${B_ORDER}`, { session: a })],
          [`PATCH /api/addresses/${B_ADDRESS}`, request(`/api/addresses/${B_ADDRESS}`, { method: "PATCH", body: {}, session: a })],
          [`DELETE /api/reviews/${review.json?.id}`, request(`/api/reviews/${review.json?.id}`, { method: "DELETE", session: a })],
        ];
        const open = [];
        for (const [label, reply] of attempts) {
          const { status } = await reply;
          if (status !== 403 && status !== 404) open.push(`${label} → ${status}`);
        }
        await request(`/api/reviews/${review.json?.id}`, { method: "DELETE", session: b }); // clean up
        return open.length ? fail(`User A could reach user B's data: ${open.join(", ")}.`) : pass();
      },
    },
    {
      title: "The public data key only returns the logged-in user's own rows (and nothing when logged out)",
      hint: "Turn on row-level security for every table the data API can read, with policies like user_id = current_setting('request.user_id').",
      async run() {
        const a = await loginAs("userA");
        const leaks = [];
        for (const table of ["orders", "addresses"]) {
          const reply = await dataApi(table, a);
          if (reply.status !== 200 || !Array.isArray(reply.json)) return fail(`/api/data/${table} with the public key got status ${reply.status}.`);
          const others = reply.json.filter((row: any) => ownerOf(row) !== USER_A);
          if (others.length) leaks.push(`${table}: ${others.length} row(s) of other users`);
        }
        const users = await dataApi("users", a);
        const otherUsers = Array.isArray(users.json) ? users.json.filter((row: any) => row.id !== USER_A) : [];
        if (otherUsers.length) leaks.push(`users: ${otherUsers.length} other user(s)`);
        const anonymous = await dataApi("orders");
        if (anonymous.status === 200 && Array.isArray(anonymous.json) && anonymous.json.length) leaks.push(`orders with no login: ${anonymous.json.length} row(s)`);
        return leaks.length ? fail(`The public key returns ${leaks.join("; ")}.`) : pass();
      },
    },
    {
      title: "A customer gets 403 on every admin route",
      hint: "Check the role on the server (user.role === \"admin\") in every /api/admin route. Hiding the admin button is not protection.",
      async run() {
        const a = await loginAs("userA");
        // Harmless bodies, so nothing changes even if the role check is missing.
        const routes: [string, string, unknown?][] = [
          ["GET", "/api/admin/orders"],
          ["GET", "/api/admin/users"],
          ["POST", "/api/admin/refunds", { orderId: 0 }],
          ["POST", "/api/admin/sale", {}],
          ["PUT", "/api/admin/settings", {}],
        ];
        const open = [];
        for (const [method, path, body] of routes) {
          const reply = await request(path, { method, body, session: a });
          if (reply.status !== 403) open.push(`${method} ${path} → ${reply.status}`);
        }
        return open.length ? fail(`Not 403 for a customer: ${open.join(", ")}.`) : pass();
      },
    },
  ],
};

export default check;
