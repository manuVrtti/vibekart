// Day 18 · Break it: a deploy sends SIGTERM to the server while a customer's order is being placed.
// Usage: npm run attack:day18-sigterm   (starts its own production copy on port 3201; needs npm run mocks)
import { start } from "./lib";
import { ACCOUNTS, login } from "../checks/lib/http";
import { mockPost } from "../checks/lib/mocks";
import { addToCart, emptyCart, placeOrder } from "../checks/lib/shop";
import { buildOnce, startNext } from "../checks/lib/servers";

async function main() {
  start("Day 18 · SIGTERM during an order");
  buildOnce();
  const server = await startNext(3201);
  const buyer = await login(ACCOUNTS.checker.email, ACCOUNTS.checker.password, server.url);
  await emptyCart(buyer, server.url);
  await addToCart(buyer, 5, 1, server.url);
  await mockPost("/razorpay/mode", { slowOrdersMs: 6000 });
  console.log("Placing an order (the payment provider is slow today: 6 s)...");
  const started = Date.now();
  const order = placeOrder(buyer, 3, undefined, 40000, server.url).catch((err) => err as Error);
  await new Promise((r) => setTimeout(r, 2000));
  console.log("2 s in: sending SIGTERM to the server (like a deploy would).");
  server.sigterm();
  const result = await order;
  await mockPost("/razorpay/mode", { slowOrdersMs: 0 });
  const s = ((Date.now() - started) / 1000).toFixed(1);
  if (result instanceof Error) console.log(`After ${s} s the customer got no answer: the order died with the server.`);
  else console.log(`After ${s} s the customer got ${result.status}${result.json?.id ? ` (order #${result.json.id})` : ""}.`);
  console.log(`Server exited with code ${await server.exited}.`);
  process.exit(0);
}

main();
