// Day 4 · Break it: try 50 wrong passwords on one account and see if anything stops us.
// Usage: npm run attack:day04-brute-force
import { start } from "./lib";
import { request, setClientIp } from "../checks/lib/http";

async function main() {
  start("Day 4 · Brute force on /api/auth/login");
  setClientIp(`203.0.113.${Math.floor(Math.random() * 250) + 1}`);
  const counts: Record<number, number> = {};
  const started = Date.now();
  for (let i = 0; i < 50; i++) {
    const reply = await request("/api/auth/login", { method: "POST", body: { email: "victim@vibekart.test", password: `guess-${i}` } });
    counts[reply.status] = (counts[reply.status] ?? 0) + 1;
  }
  console.log(`50 wrong passwords in ${Date.now() - started} ms. Answers by status:`, counts);
  const real = await request("/api/auth/login", { method: "POST", body: { email: "victim@vibekart.test", password: "Victim@123" } });
  console.log(`The right password straight after: status ${real.status}.`);
  console.log(counts[429] ? "Good: the server started saying 429 (too many tries)." : "Nothing slowed us down. An attacker can try a lakh passwords an hour.");
  process.exit(0);
}

main();
