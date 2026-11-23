// Day 7 · Break it: rotate the database password the naive way and watch requests fail.
// Usage: npm run attack:day07-naive-rotation
// This is a simulation: it never changes your real password. It connects the way the app would
// in the minutes after you changed the password in Neon but before the app got the new one.
import pg from "pg";
import { start } from "./lib";

async function main() {
  start("Day 7 · Naive password rotation (simulation)");
  const url = new URL(process.env.DATABASE_URL ?? "");
  const stale = new URL(url);
  stale.password = "the-old-password";
  for (let i = 1; i <= 5; i++) {
    const client = new pg.Client({ connectionString: stale.toString(), connectionTimeoutMillis: 5000 });
    try {
      await client.connect();
      console.log(`Request ${i}: connected (your local database doesn't check passwords, so the simulation can't fail here).`);
      await client.end();
    } catch (err) {
      console.log(`Request ${i}: FAILED: ${(err as Error).message}`);
    }
  }
  console.log("\nThe naive way: change the password in Neon, then update Vercel, then redeploy.");
  console.log("Every request between step 1 and the new deploy fails. Your runbook should allow two valid passwords during the switch.");
  process.exit(0);
}

main();
