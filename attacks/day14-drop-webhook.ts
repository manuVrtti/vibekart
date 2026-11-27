// Day 14 · Break it: the customer pays, but the webhook never arrives. The bank says "debited";
// VibeKart says "pending".
// Usage: npm run attack:day14-drop-webhook
import { start } from "./lib";
import { loginAs } from "../checks/lib/http";
import { pendingOrder } from "../checks/lib/shop";
import { capture, orderStatus } from "../checks/lib/payments";

async function main() {
  start("Day 14 · Dropped webhook");
  const order = await pendingOrder(await loginAs("checker"), 3);
  const paid = await capture(order.razorpayOrderId, false);
  console.log(`Razorpay captured ${paid.razorpay_payment_id} for order #${order.id}, and the webhook was lost.`);
  await new Promise((resolve) => setTimeout(resolve, 2000));
  console.log(`VibeKart says order #${order.id} is: ${(await orderStatus(order.id)).status}`);
  console.log("\nWhat will notice and fix this? Try: POST /api/cron/reconcile with your CRON_SECRET.");
  process.exit(0);
}

main();
