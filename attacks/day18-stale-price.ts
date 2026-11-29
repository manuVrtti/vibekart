// Day 18 · Break it: a seller changes a price. What do shoppers see?
// Usage: npm run attack:day18-stale-price
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";

async function main() {
  start("Day 18 · Stale price");
  const id = 13;
  const before = await request(`/api/products/${id}`);
  const price = Number((before.json?.product ?? before.json)?.price);
  console.log(`Product ${id} costs Rs. ${price}. The seller changes it to Rs. ${price + 7}...`);
  const seller = await loginAs("seller");
  await request(`/api/seller/products/${id}`, { method: "PATCH", body: { price: price + 7 }, session: seller });
  for (let s = 1; s <= 5; s++) {
    await new Promise((r) => setTimeout(r, 1000));
    const now = await request(`/api/products/${id}`);
    console.log(`  after ${s} s the API says Rs. ${(now.json?.product ?? now.json)?.price}`);
  }
  await request(`/api/seller/products/${id}`, { method: "PATCH", body: { price }, session: seller });
  console.log(`Price put back to Rs. ${price}.`);
  process.exit(0);
}

main();
