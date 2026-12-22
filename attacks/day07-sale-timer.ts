// Day 7 · Break it: schedule the Midnight Mega Sale for 12:00 AM India time and see when it really starts.
// Usage: npm run attack:day07-sale-timer
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { sql } from "../checks/lib/db";

async function main() {
  start("Day 7 · The sale that started at 5:30 AM");
  const admin = await loginAs("admin");
  const name = `Midnight test sale ${Date.now()}`;
  // Exactly what the admin form's date picker sends: no time zone.
  const reply = await request("/api/admin/sale", { method: "POST", body: { name, startsAt: "2027-01-26T00:00", endsAt: "2027-01-26T23:59" }, session: admin });
  console.log(`Admin form sent startsAt = "2027-01-26T00:00" (meaning midnight in India) → ${reply.status}`);
  const [row] = await sql("SELECT extract(epoch FROM starts_at)::float AS epoch FROM sales WHERE name = $1", [name]);
  if (row) {
    const startsAt = new Date(row.epoch * 1000);
    console.log(`Saved as ${startsAt.toISOString()} (UTC)`);
    console.log(`Shoppers in India see it start at: ${startsAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`);
  }
  await sql("DELETE FROM sales WHERE name = $1", [name]);
  console.log("\nMidnight in India is 18:30 UTC the day before. (The test sale was removed.)");
  process.exit(0);
}

main();
