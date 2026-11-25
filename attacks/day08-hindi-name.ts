// Day 8 · Break it: a seller saves a product called "पनीर 🧀".
// Usage: npm run attack:day08-hindi-name
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { sql } from "../checks/lib/db";

async function main() {
  start("Day 8 · Hindi and emoji in a product name");
  const seller = await loginAs("seller");
  const name = "पनीर 🧀";
  const created = await request("/api/seller/products", { method: "POST", body: { name, description: "Fresh paneer", category: "grocery", price: 99, stock: 0 }, session: seller });
  const id = created.json?.id;
  const [row] = await sql("SELECT name FROM products WHERE id = $1", [id]);
  console.log(`Sent:  "${name}"`);
  console.log(`Saved: "${row?.name}"`);
  if (id) await sql("DELETE FROM products WHERE id = $1", [id]);
  console.log("\n(The test product was removed.)");
  process.exit(0);
}

main();
