// Day 7 · Break it: two signups for the same email, typed differently, at the same moment.
// Usage: npm run attack:day07-duplicate-signup
import { start } from "./lib";
import { request } from "../checks/lib/http";
import { sql } from "../checks/lib/db";

async function main() {
  start("Day 7 · Duplicate signup");
  const stamp = Date.now();
  const emails = [`Priya${stamp}@Example.test`, `priya${stamp}@example.test`];
  const replies = await Promise.all(
    emails.map((email) =>
      request("/api/auth/signup", {
        method: "POST",
        body: { email, name: "Priya", password: "Priya@1234", turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" },
      }),
    ),
  );
  emails.forEach((e, i) => console.log(`Signup ${e} → ${replies[i].status}`));
  const rows = await sql("SELECT id, email FROM users WHERE lower(email) = lower($1)", [emails[0]]);
  console.log(`\nAccounts in the database for this email: ${rows.length}`);
  rows.forEach((r) => console.log(`  #${r.id} ${r.email}`));
  console.log("\nOne person, two accounts. A \"find, then create\" check in code can't stop this; a unique index can.");
  process.exit(0);
}

main();
