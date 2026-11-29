// Day 20 · Game day: the database goes offline for 10 minutes.
// This starts a production copy of the app on port 3300 that reaches the database through a small proxy,
// then cuts the proxy. Your real database is not touched. Watch /healthz, /readyz and your alerts.
// Usage: npm run attack:day20-db-outage            (waits 1 minute, then 10 minutes offline)
//        npm run attack:day20-db-outage -- 2       (2 minutes offline)
import { start } from "./lib";
import { buildOnce, startNext } from "../checks/lib/servers";
import { startDbProxy } from "../checks/lib/db-proxy";

const MINUTES = Number(process.argv[2]) || 10;
const code = (url: string) => fetch(url, { signal: AbortSignal.timeout(3000) }).then((r) => String(r.status), () => "no answer");

async function main() {
  start("Day 20 · Database outage (game day)");
  buildOnce();
  const proxy = await startDbProxy(process.env.DATABASE_URL!, 5547);
  const server = await startNext(3300, { DATABASE_URL: proxy.url, DIRECT_URL: proxy.url });
  const report = async () => console.log(`  ${new Date().toLocaleTimeString("en-IN")}  /healthz ${await code(`${server.url}/healthz`)}  /readyz ${await code(`${server.url}/readyz`)}`);
  console.log(`App copy running at ${server.url}. The database goes offline in 1 minute. Get your status page ready.`);
  const timer = setInterval(report, 30000);
  await report();
  await new Promise((r) => setTimeout(r, 60000));
  proxy.goOffline();
  console.log(`\nDATABASE OFFLINE for ${MINUTES} minutes. Post a status update now.`);
  await new Promise((r) => setTimeout(r, MINUTES * 60000));
  clearInterval(timer);
  await server.stop();
  proxy.close();
  console.log("\nGame day over. The copy is stopped. Now write POSTMORTEM.md.");
  process.exit(0);
}

main();
