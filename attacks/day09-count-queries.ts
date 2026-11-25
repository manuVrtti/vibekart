// Day 9 · Break it: count how many database queries one product-list request runs.
// Uses Postgres's own counter of finished transactions (each plain query is one).
// Usage: npm run attack:day09-count-queries
import { start } from "./lib";
import { request } from "../checks/lib/http";
import { sql } from "../checks/lib/db";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function committed() {
  await sql("SELECT pg_stat_clear_snapshot()");
  const [row] = await sql("SELECT xact_commit::bigint AS n FROM pg_stat_database WHERE datname = current_database()");
  return Number(row.n);
}

async function main() {
  start("Day 9 · Queries per request");
  console.log("Waiting for Postgres to publish its counters (about 10 seconds each time)...");
  await request("/api/products?page=3");
  await sleep(11000);
  const before = await committed();
  for (let i = 0; i < 10; i++) await request("/api/products?page=3");
  await sleep(11000);
  const perRequest = ((await committed()) - before - 2) / 10;
  console.log(`\nOne GET /api/products runs about ${Math.round(perRequest)} queries.`);
  console.log("24 products and 25 queries means one query per product: the N+1 problem.");
  process.exit(0);
}

main();
