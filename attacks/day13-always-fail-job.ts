// Day 13 · Break it: a customer whose email address always bounces. Where does that job end up?
// Usage: npm run attack:day13-always-fail-job
import { start } from "./lib";
import { login, request } from "../checks/lib/http";
import { addToCart, placeOrder } from "../checks/lib/shop";

async function main() {
  start("Day 13 · A job that always fails");
  const email = `always-fail@d${Date.now()}.test`;
  await request("/api/auth/signup", {
    method: "POST",
    body: { email, name: "Bounce Bose", password: "Bounce@12345", phone: `97${String(Date.now()).slice(-8)}`, turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" },
    headers: { "cf-turnstile-response": "XXXX.DUMMY.TOKEN.XXXX" },
  });
  const session = await login(email, "Bounce@12345");
  const address = await request("/api/addresses", {
    method: "POST",
    body: { name: "Bounce Bose", line1: "1 Nowhere Road", city: "Pune", state: "Maharashtra", pincode: "411001", phone: "9700000000" },
    session,
  });
  await addToCart(session, 5);
  const started = performance.now();
  const placed = await placeOrder(session, address.json?.address?.id ?? address.json?.id, undefined, 60000).catch((err) => err as Error);
  const ms = Math.round(performance.now() - started);
  console.log(placed instanceof Error ? `No answer: ${placed.message}` : `Order answered ${placed.status} after ${ms} ms.`);
  console.log(`\nThe mock rejects every email to ${email}. Watch your worker's logs: how many times does it retry,`);
  console.log("how long does it wait between tries, and where does the job go when it gives up? (GET /api/admin/dead-letters)");
  process.exit(0);
}

main();
