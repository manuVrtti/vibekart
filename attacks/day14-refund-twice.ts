// Day 14 · Break it: two support agents click Refund on the same order at the same moment.
// Usage: npm run attack:day14-refund-twice
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { mockGet } from "../checks/lib/mocks";
import { pendingOrder } from "../checks/lib/shop";
import { capture, orderStatus } from "../checks/lib/payments";

async function main() {
  start("Day 14 · Double refund");
  const order = await pendingOrder(await loginAs("checker"), 3);
  const paid = await capture(order.razorpayOrderId, true);
  for (let i = 0; i < 15 && (await orderStatus(order.id)).status !== "paid"; i++) await new Promise((r) => setTimeout(r, 1000));
  console.log(`Order #${order.id} is ${(await orderStatus(order.id)).status}. Two refunds at once...`);
  const admin = await loginAs("admin");
  const replies = await Promise.all([1, 2].map(() => request("/api/admin/refunds", { method: "POST", body: { orderId: order.id }, session: admin })));
  replies.forEach((r, i) => console.log(`Refund ${i + 1} → ${r.status} ${r.text.slice(0, 100)}`));
  const { refunds } = await mockGet("/razorpay");
  console.log(`\nRazorpay sent back money ${refunds.filter((r: any) => r.payment_id === paid.razorpay_payment_id).length} time(s) for one payment.`);
  process.exit(0);
}

main();
