// Day 9 · Break it: 300 requests at the same moment, until the database runs out of connections.
// Usage: npm run attack:day09-too-many-connections
import { start } from "./lib";
import { request } from "../checks/lib/http";

async function main() {
  start("Day 9 · 300 requests at once");
  const replies = await Promise.all(
    Array.from({ length: 300 }, (_, i) => request(`/api/products?page=${(i % 50) + 1}`, { timeoutMs: 90000 }).catch((err: Error) => err)),
  );
  const counts = new Map<string, number>();
  let example = "";
  for (const r of replies) {
    const key = r instanceof Error ? "no answer" : String(r.status);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    if (!(r instanceof Error) && r.status >= 500 && !example) example = r.text.slice(0, 160);
  }
  console.log("Results:", [...counts].map(([k, v]) => `${k}: ${v}`).join(", "));
  if (example) console.log(`\nA failed answer said: ${example}`);
  console.log("\nLook in your npm run dev terminal for \"too many clients\" / \"remaining connection slots\".");
  process.exit(0);
}

main();
