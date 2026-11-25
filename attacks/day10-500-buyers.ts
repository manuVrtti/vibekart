// Day 10 · Break it: 500 people tap Buy on the last item at the same moment.
// Usage: npm run attack:day10-500-buyers
import { start } from "./lib";
import { loginAs, type ACCOUNTS } from "../checks/lib/http";
import { sql } from "../checks/lib/db";
import { addToCart, allAtOnce, emptyCart, placeOrder } from "../checks/lib/shop";

const PRODUCT = 11;
// Six shoppers (each with a saved address from the seed) share the 500 taps.
const BUYERS: [keyof typeof ACCOUNTS, number][] = [["checker", 3], ["eval1", 5], ["eval2", 6], ["eval3", 7], ["eval4", 8], ["eval5", 9]];

async function main() {
  start("Day 10 · 500 buyers, 1 item");
  const buyers = await Promise.all(BUYERS.map(async ([account, address]) => ({ session: await loginAs(account), address })));
  await sql("UPDATE products SET stock = 1 WHERE id = $1", [PRODUCT]);
  const [{ id: before }] = await sql("SELECT coalesce(max(id), 0)::int AS id FROM orders");
  for (const b of buyers) {
    await emptyCart(b.session);
    await addToCart(b.session, PRODUCT);
  }
  console.log("Stock set to 1. Firing 500 orders...");
  const replies = await allAtOnce(500, (i) => placeOrder(buyers[i % 6].session, buyers[i % 6].address, undefined, 120000));
  const ok = replies.filter((r) => !(r instanceof Error) && r.status < 300).length;
  const [{ stock }] = await sql("SELECT stock FROM products WHERE id = $1", [PRODUCT]);
  const [{ count }] = await sql("SELECT count(DISTINCT o.id)::int AS count FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.id > $1 AND i.product_id = $2", [before, PRODUCT]);
  console.log(`Successful answers: ${ok}`);
  console.log(`Orders created: ${count}`);
  console.log(`Stock now: ${stock}`);
  await sql("UPDATE products SET stock = 50 WHERE id = $1", [PRODUCT]);
  for (const b of buyers) await emptyCart(b.session);
  console.log("\n(Stock put back to 50.)");
  process.exit(0);
}

main();
