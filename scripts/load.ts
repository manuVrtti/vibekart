// Load test with autocannon: many users hitting one route at once. Only for your own app.
// It starts its own production copy of VibeKart (port 3150) so it can also watch the server's memory.
// The result is saved in load-results/. Commit that file: the Day 18 check reads the newest one.
// Usage: npm run load                                (200 users, 10 minutes, /api/products/1)
//        npm run load -- --route "/api/products?page=2" --users 50 --minutes 1
import "./load-env";
import fs from "fs";
import autocannon from "autocannon";
import { buildOnce, startNext } from "../checks/lib/servers";

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const ROUTE = arg("route", "/api/products/1");
const USERS = Number(arg("users", "200"));
const MINUTES = Number(arg("minutes", "10"));

const mb = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;

async function main() {
  console.log("Safety rule: only load-test apps you own.\n");
  console.log("Building and starting a production copy on port 3150...");
  buildOnce();
  const server = await startNext(3150);
  const times: number[] = [];
  let serverErrors = 0;

  console.log(`${USERS} users → ${ROUTE} for ${MINUTES} minute(s)...`);
  const warmUpMs = Math.min(30000, MINUTES * 6000);
  let heapStart = 0;
  setTimeout(async () => (heapStart = await server.heap()), warmUpMs);
  const progress = setInterval(async () => console.log(`  ${times.length} requests so far, heap ${mb(await server.heap())} MB`), 30000);

  const summary = await new Promise<autocannon.Result>((resolve, reject) => {
    const run = autocannon({ url: server.url + ROUTE, connections: USERS, duration: MINUTES * 60, timeout: 10 }, (err, result) =>
      err ? reject(err) : resolve(result),
    );
    run.on("response", (_client: unknown, status: number, _bytes: number, responseTime: number) => {
      times.push(responseTime);
      if (status >= 500) serverErrors++;
    });
  });
  clearInterval(progress);
  await new Promise((r) => setTimeout(r, 2000)); // let the server settle
  const heapEnd = await server.heap();
  await server.stop();

  const sorted = times.sort((a, b) => a - b);
  const p = (q: number) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0);
  const failed = serverErrors + summary.errors + summary.timeouts;
  const total = times.length + summary.errors + summary.timeouts;
  const result = {
    route: ROUTE,
    users: USERS,
    minutes: MINUTES,
    finishedAt: new Date().toISOString(),
    requests: total,
    errors: failed,
    errorRatePercent: Math.round((failed / Math.max(1, total)) * 10000) / 100,
    p50Ms: p(0.5),
    p95Ms: p(0.95),
    heapStartMB: mb(heapStart),
    heapEndMB: mb(heapEnd),
    heapGrowthPercent: heapStart ? Math.round(((heapEnd - heapStart) / heapStart) * 1000) / 10 : null,
  };
  fs.mkdirSync("load-results", { recursive: true });
  const file = `load-results/${result.finishedAt.slice(0, 19).replace(/[:T]/g, "-")}.json`;
  fs.writeFileSync(file, JSON.stringify(result, null, 2) + "\n");
  console.log("\n" + JSON.stringify(result, null, 2));
  console.log(`\nSaved ${file}. Commit it: the Day 18 check reads the newest result.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
