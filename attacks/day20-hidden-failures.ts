// Day 20 · Break it: three things go wrong at once in your app for 10 minutes. This script won't say which.
// Find them with your logs, error tracker and dashboards. Then check: npm run attack:day20-hidden-failures -- --reveal
// It uses the mock services, plus a little traffic from test shoppers so the failures show up.
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { mockPost } from "../checks/lib/mocks";
import { addToCart, emptyCart, placeOrder } from "../checks/lib/shop";

const MINUTES = Number(process.argv[2]) || 10;
const FAILURES = [
  "The email service rejects every message (order confirmations and OTPs fail).",
  "The AI provider answers most requests with 429 Too Many Requests.",
  "The payment provider fails every new payment order, so checkout fails.",
];

async function setFailures(on: boolean) {
  await mockPost("/email/mode", { mode: on ? "off" : "on" });
  await mockPost("/llm/mode", { mode: on ? "ratelimit" : "normal" });
  await mockPost("/razorpay/mode", { failOrders: on });
}

async function main() {
  start("Day 20 · Hidden failures");
  if (process.argv.includes("--reveal")) {
    console.log("The three failures were:");
    FAILURES.forEach((f, i) => console.log(`  ${i + 1}. ${f}`));
    return process.exit(0);
  }
  await setFailures(true);
  console.log(`Three hidden failures are on for ${MINUTES} minutes. Shoppers are using the app. Go find them.`);
  process.on("SIGINT", async () => (await setFailures(false), process.exit(0)));
  const end = Date.now() + MINUTES * 60000;
  const shopper = await loginAs("checker");
  const asker = await loginAs("eval5");
  while (Date.now() < end) {
    await emptyCart(shopper).catch(() => {});
    await addToCart(shopper, 5).catch(() => {});
    await placeOrder(shopper, 3).catch(() => {});
    await request("/api/assistant/chat", { method: "POST", body: { messages: [{ role: "user", content: `Any good earbuds? ${Date.now()}` }] }, session: asker }).catch(() => {});
    await new Promise((r) => setTimeout(r, 15000));
  }
  await setFailures(false);
  await emptyCart(shopper).catch(() => {});
  console.log("Time's up: everything is back to normal. Write down what broke, then run with --reveal.");
  process.exit(0);
}

main();
