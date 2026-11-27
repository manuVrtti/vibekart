// Day 13 · Break it: switch off the fake email service and time an order.
// Usage: npm run attack:day13-email-down
import { start } from "./lib";
import { loginAs } from "../checks/lib/http";
import { mockPost } from "../checks/lib/mocks";
import { addToCart, emptyCart, placeOrder } from "../checks/lib/shop";

async function main() {
  start("Day 13 · Email service down");
  const buyer = await loginAs("checker");
  await emptyCart(buyer);
  await addToCart(buyer, 5);
  await mockPost("/email/mode", { mode: "off" });
  console.log("Email service: OFF. Placing an order...");
  const started = performance.now();
  const placed = await placeOrder(buyer, 3, undefined, 60000).catch((err) => err as Error);
  const ms = Math.round(performance.now() - started);
  await mockPost("/email/mode", { mode: "on" });
  await emptyCart(buyer);
  if (placed instanceof Error) console.log(`No answer after ${ms} ms: ${placed.message}`);
  else console.log(`Answered ${placed.status} after ${ms} ms${placed.status >= 300 ? `: ${placed.text.slice(0, 200)}` : ` (order #${placed.json?.id})`}`);
  console.log("Email service: back ON.");
  process.exit(0);
}

main();
