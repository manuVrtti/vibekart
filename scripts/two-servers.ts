// Runs two copies of VibeKart behind a simple load balancer, like a host with two instances.
//   http://localhost:3000  the load balancer (use this one)
//   http://localhost:3001  copy 1      http://localhost:3002  copy 2
// Stop npm run dev first: the load balancer takes its port.
// Type "term 1" (or "term 2") and Enter to send SIGTERM to a copy, as a deploy would. Ctrl+C stops everything.
// Usage: npm run two-servers   (needs npm run mocks running; builds the app first if needed)
import "./load-env";
import readline from "readline";
import { startTwoServers } from "../checks/lib/servers";

async function main() {
  console.log("Building and starting two copies of the app...");
  const { url, servers, stop } = await startTwoServers(false, [3000, 3001, 3002]);
  console.log(`\nLoad balancer: ${url}  (copies on ${servers.map((s) => s.url).join(" and ")})`);
  console.log('Type "term 1" or "term 2" to send SIGTERM to a copy. Ctrl+C to stop.\n');
  servers.forEach((s, i) => s.exited.then((code) => console.log(`Copy ${i + 1} exited (code ${code}).`)));
  readline.createInterface({ input: process.stdin }).on("line", (line) => {
    const n = Number(line.trim().match(/^term\s+([12])$/)?.[1]);
    if (n) {
      console.log(`Sending SIGTERM to copy ${n}...`);
      servers[n - 1].sigterm();
    }
  });
  process.on("SIGINT", async () => {
    await stop();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
