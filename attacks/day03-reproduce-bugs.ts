// Day 3 · Break it: reproduce the three planted bugs so you can read the errors yourself.
// Usage: npm run attack:day03-reproduce-bugs   (keep npm run dev running and watch its terminal)
import { assertSafeTarget, SAFETY_RULE } from "../checks/lib/target";
import { loginAs, request } from "../checks/lib/http";

async function main() {
  assertSafeTarget();
  console.log(SAFETY_RULE + "\n");
  const session = await loginAs("checker");

  console.log("Bug 1: order total with a coupon");
  const cart = await request("/api/cart", { session });
  for (const item of cart.json?.items ?? []) await request(`/api/cart/${item.productId}`, { method: "DELETE", session });
  await request("/api/cart", { method: "POST", body: { productId: 4, qty: 2 }, session });
  await request("/api/cart", { method: "POST", body: { productId: 5, qty: 1 }, session });
  const order = await request("/api/orders", { method: "POST", body: { addressId: 3, couponCode: "WELCOME10" }, session });
  console.log(`   Cart is Rs. 3897. WELCOME10 gives 10% off, so we expect Rs. 3507.3.`);
  console.log(`   The server answered: status ${order.status}, total ${order.json?.total}\n`);

  console.log("Bug 2: a bad order request");
  const bad = await request("/api/orders", { method: "POST", body: { addressId: "abc" }, session });
  console.log(`   Sent { addressId: "abc" }. Got status ${bad.status}.`);
  console.log("   Now read the error and stack trace in the terminal running npm run dev.\n");

  console.log("Bug 3: a bad address");
  const address = await request("/api/addresses", { method: "POST", body: { pincode: "12" }, session });
  console.log(`   Sent an address with no name and pincode "12". Got status ${address.status}: ${address.text}`);
  const list = await request("/api/addresses", { session });
  console.log(`   Yet the checker still has ${list.json?.addresses?.length} saved address(es). Was anything saved?`);
}

main();
