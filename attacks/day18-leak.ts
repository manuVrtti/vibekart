// Day 18 · Break it: hit the product endpoint 20,000 times and watch the server's memory.
// Usage: npm run attack:day18-leak   (starts its own production copy on port 3150)
import { start } from "./lib";
import { buildOnce, startNext } from "../checks/lib/servers";

const mb = (b: number) => `${Math.round(b / 1024 / 1024)} MB`;

async function main() {
  start("Day 18 · Memory leak");
  buildOnce();
  const server = await startNext(3150);
  const route = process.argv[2] || "/api/products/1";
  console.log(`Heap at start: ${mb(await server.heap())}`);
  for (let round = 1; round <= 4; round++) {
    await Promise.all(Array.from({ length: 50 }, async () => {
      for (let i = 0; i < 100; i++) await fetch(server.url + route).then((r) => r.arrayBuffer()).catch(() => {});
    }));
    console.log(`After ${round * 5000} requests to ${route}: heap ${mb(await server.heap())} (after garbage collection)`);
  }
  console.log("\nIf the heap keeps climbing after garbage collection, something keeps every request in memory.");
  await server.stop();
  process.exit(0);
}

main();
