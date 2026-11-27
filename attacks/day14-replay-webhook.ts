// Day 14 · Break it: Razorpay retries webhooks, so the same real event can arrive three times.
// Usage: npm run attack:day14-replay-webhook
import { start } from "./lib";
import { loginAs } from "../checks/lib/http";
import { pendingOrder } from "../checks/lib/shop";
import { amountOf, capture, orderStatus, sendWebhook, signedWebhook } from "../checks/lib/payments";

async function main() {
  start("Day 14 · Replayed webhook");
  const order = await pendingOrder(await loginAs("checker"), 3);
  const paid = await capture(order.razorpayOrderId, false);
  const { body, signature } = signedWebhook(paid.razorpay_payment_id, order.razorpayOrderId, await amountOf(order.razorpayOrderId));
  const eventId = `evt_replay_${Date.now()}`;
  for (let i = 1; i <= 3; i++) console.log(`Delivery ${i} of event ${eventId} → ${(await sendWebhook(body, signature, eventId)).status}`);
  await new Promise((resolve) => setTimeout(resolve, 3000));
  const after = await orderStatus(order.id);
  console.log(`\nOrder #${order.id}: ${after.status}, ${after.payments.length} payment rows (should be 1)`);
  process.exit(0);
}

main();
