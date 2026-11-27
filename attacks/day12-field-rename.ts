// Day 12 · Break it: "let's rename mrp to list_price". What happens to a partner app built on day one?
// This is a simulation: it doesn't change your database. It takes the real partner response, renames the
// field the way the migration would (the route passes database rows straight through), and runs a tiny
// partner app against both versions.
// Usage: npm run attack:day12-field-rename
import { start } from "./lib";
import { request } from "../checks/lib/http";

const PARTNER_KEY = "vk_partner_3f9a1c7e5b2d4a60"; // "ShopNow Partner App"

// The partner's code, written against the response they saw on day one.
function partnerApp(products: any[]) {
  return products.slice(0, 3).map((p) => `${p.name}: Rs. ${p.price} (MRP Rs. ${p.mrp.toLocaleString("en-IN")}, save ${Math.round(100 - (p.price / p.mrp) * 100)}%)`);
}

async function main() {
  start("Day 12 · Field rename");
  const reply = await request("/api/partner/products?page=1", { headers: { "x-api-key": PARTNER_KEY } });
  if (reply.status !== 200) {
    console.log(`GET /api/partner/products → ${reply.status}. (Moved it to /api/v1? Then this rename can't break it: good.)`);
    process.exit(0);
  }
  const products = reply.json.products ?? reply.json.data ?? reply.json;
  console.log("Today the partner app shows:");
  partnerApp(products).forEach((line) => console.log("  " + line));

  const renamed = products.map(({ mrp, ...rest }: any) => ({ ...rest, list_price: mrp }));
  console.log("\nAfter ALTER TABLE products RENAME COLUMN mrp TO list_price, the same app:");
  try {
    partnerApp(renamed).forEach((line) => console.log("  " + line));
  } catch (err) {
    console.log(`  CRASH: ${(err as Error).message}`);
  }
  console.log("\nFix: serve a fixed v1 shape from /api/v1/products, and add new fields (or a /v2) instead of renaming.");
  process.exit(0);
}

main();
