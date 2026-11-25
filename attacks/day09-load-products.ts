// Day 9 · Break it: load-test the product list and print how slow it is.
// Usage: npm run attack:day09-load-products
import { start } from "./lib";
import { request } from "../checks/lib/http";

async function main() {
  start("Day 9 · Load test: 200 requests to /api/products, 20 at a time");
  const times: number[] = [];
  let errors = 0;
  for (let round = 0; round < 10; round++) {
    await Promise.all(
      Array.from({ length: 20 }, async (_, i) => {
        const page = ((round * 20 + i) * 37) % 2000 + 1;
        const started = performance.now();
        const reply = await request(`/api/products?page=${page}`, { timeoutMs: 60000 }).catch(() => null);
        if (!reply || reply.status !== 200) errors++;
        else times.push(performance.now() - started);
      }),
    );
    process.stdout.write(".");
  }
  times.sort((a, b) => a - b);
  const at = (q: number) => Math.round(times[Math.floor(q * (times.length - 1))] ?? 0);
  console.log(`\n\nOK: ${times.length}  errors: ${errors}`);
  console.log(`median ${at(0.5)} ms · p95 ${at(0.95)} ms · slowest ${at(1)} ms`);
  console.log("\nNext: npm run attack:day09-count-queries to see why.");
  process.exit(0);
}

main();
