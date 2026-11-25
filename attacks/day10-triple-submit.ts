// Day 10 · Break it: an impatient buyer taps Pay three times. Same request, same Idempotency-Key.
// Usage: npm run attack:day10-triple-submit
import crypto from "crypto";
import { start } from "./lib";
import { loginAs } from "../checks/lib/http";
import { sql } from "../checks/lib/db";
import { addToCart, allAtOnce, emptyCart, placeOrder } from "../checks/lib/shop";

async function main() {
  start("Day 10 · Triple submit");
  const buyer = await loginAs("checker");
  await emptyCart(buyer);
  await addToCart(buyer, 5);
  const [{ id: before }] = await sql("SELECT coalesce(max(id), 0)::int AS id FROM orders");
  const key = crypto.randomUUID();
  const replies = await allAtOnce(3, () => placeOrder(buyer, 3, key, 60000));
  replies.forEach((r, i) => console.log(`Tap ${i + 1} → ${r instanceof Error ? r.message : `${r.status} order #${r.json?.id ?? "-"}`}`));
  const [{ count }] = await sql("SELECT count(*)::int AS count FROM orders WHERE id > $1 AND user_id = 12", [before]);
  console.log(`\nOrders created: ${count} (Idempotency-Key ${key})`);
  await emptyCart(buyer);
  process.exit(0);
}

main();
