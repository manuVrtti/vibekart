// Day 12 · Break it: send bad data to four endpoints and read what comes back.
// Usage: npm run attack:day12-bad-data
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";

const BAD: [string, string, unknown][] = [
  ["POST", "/api/products/abc/reviews", { rating: "lots", body: 42 }],
  ["GET", "/api/orders/abc", undefined],
  ["POST", "/api/cart", { productId: "abc", qty: 0 }],
  ["POST", "/api/addresses", { pincode: "abc" }],
];

async function main() {
  start("Day 12 · Bad data");
  const session = await loginAs("userA");
  for (const [method, path, body] of BAD) {
    const reply = await request(path, { method, body, session });
    console.log(`${method} ${path} → ${reply.status}`);
    console.log(`  ${reply.text.slice(0, 300)}${reply.text.length > 300 ? "..." : ""}\n`);
  }
  console.log("Look for: file paths and stack traces, a different error shape on each endpoint, no request ID.");
  process.exit(0);
}

main();
