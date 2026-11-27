// Day 13 · Break it: the daily digest is triggered again before the last run finished (a slow run, a retry,
// two servers). Without a lock, every run does the work and the admin gets several digests.
// Usage: npm run attack:day13-cron-overlap
import { start } from "./lib";
import { request } from "../checks/lib/http";
import { mockGet } from "../checks/lib/mocks";

async function main() {
  start("Day 13 · Overlapping cron runs");
  const since = (await mockGet("/email?to=admin@vibekart.test")).messages.length;
  const auth = { authorization: `Bearer ${process.env.CRON_SECRET}` };
  const runs = await Promise.all([1, 2, 3].map(() => request("/api/cron/daily-digest", { headers: auth })));
  runs.forEach((r, i) => console.log(`Run ${i + 1} → ${r.status} ${r.text.slice(0, 120)}`));
  await new Promise((resolve) => setTimeout(resolve, 3000));
  const digests = (await mockGet("/email?to=admin@vibekart.test")).messages.slice(since).filter((m: any) => /digest/i.test(m.subject));
  console.log(`\nDigest emails the admin just received: ${digests.length} (should be 1)`);
  process.exit(0);
}

main();
