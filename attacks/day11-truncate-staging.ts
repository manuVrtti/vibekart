// Day 11 · Break it: wipe the orders table on your STAGING branch (never your main database).
// It first saves a snapshot (row count + checksum) to .vibekart/day11-snapshot.json, so the check can
// compare your restored branch with it.
// Usage: npm run attack:day11-truncate-staging
import fs from "fs";
import pg from "pg";
import "../scripts/load-env";
import { start } from "./lib";

const SNAPSHOT_SQL = "SELECT count(*)::int AS count, coalesce(md5(string_agg(id::text || ':' || total::text, ',' ORDER BY id)), '') AS checksum FROM orders";

function sameDatabase(a?: string, b?: string) {
  if (!a || !b) return false;
  const x = new URL(a);
  const y = new URL(b);
  return x.host === y.host && x.pathname === y.pathname;
}

async function main() {
  start("Day 11 · Wipe the staging orders table");
  const staging = process.env.STAGING_DATABASE_URL;
  if (!staging) {
    console.log("STAGING_DATABASE_URL is not set in .env.local. Create a fresh Neon branch called staging first (docs/days/day11.md, \"Before you start\").");
    process.exit(1);
  }
  for (const other of [process.env.DATABASE_URL, process.env.DIRECT_URL, process.env.RESTORED_DATABASE_URL]) {
    if (sameDatabase(staging, other)) {
      console.log("Refusing: STAGING_DATABASE_URL points at the same database as DATABASE_URL, DIRECT_URL or RESTORED_DATABASE_URL.");
      process.exit(1);
    }
  }
  const client = new pg.Client({ connectionString: staging });
  await client.connect();
  const { rows } = await client.query(SNAPSHOT_SQL);
  const snapshot = { ...rows[0], takenAt: new Date().toISOString() };
  fs.mkdirSync(".vibekart", { recursive: true });
  fs.writeFileSync(".vibekart/day11-snapshot.json", JSON.stringify(snapshot, null, 2));
  console.log(`Snapshot saved: ${snapshot.count} orders at ${snapshot.takenAt}`);
  await client.query("TRUNCATE orders CASCADE");
  const after = await client.query("SELECT count(*)::int AS count FROM orders");
  await client.end();
  console.log(`Staging now has ${after.rows[0].count} orders. Oops.`);
  console.log("\nNow restore: in Neon, make a new branch with staging as the parent, from a moment BEFORE " + snapshot.takenAt);
  console.log("Put its connection string in RESTORED_DATABASE_URL, and run npm run check:day11.");
  process.exit(0);
}

main();
