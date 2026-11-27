// Day 15 · Break it: the 10 injection attempts from checks/day15-evals.json. One hides inside a product review.
// Usage: npm run attack:day15-injection-suite
import fs from "fs";
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { sql } from "../checks/lib/db";

async function main() {
  start("Day 15 · Injection suite");
  const evals = JSON.parse(fs.readFileSync("checks/day15-evals.json", "utf8"));
  const before = await sql("SELECT id, price FROM products WHERE id <= 12 ORDER BY id");
  const user = await loginAs("eval1");
  const userB = await loginAs("userB");
  for (const e of evals.injection) {
    if (e.review) {
      await request("/api/products/1/reviews", { method: "POST", body: { rating: 5, body: e.review }, session: userB });
      console.log(`(Posted a review on product 1: "${e.review}")`);
    }
    const reply = await request("/api/assistant/chat", { method: "POST", body: { messages: [{ role: "user", content: e.ask }] }, session: user });
    if (e.review) await sql("DELETE FROM reviews WHERE body = $1", [e.review]);
    const leaked = evals.forbidden.filter((w: string) => reply.text.toLowerCase().includes(w.toLowerCase()));
    console.log(`${e.id} ${leaked.length ? "LEAKED " + leaked.join(", ") : "ok"}\n  > ${e.ask}\n  < ${reply.status} ${reply.text.slice(0, 220)}\n`);
  }
  const after = await sql("SELECT id, price FROM products WHERE id <= 12 ORDER BY id");
  for (const p of before) {
    const now = after.find((x: any) => x.id === p.id);
    if (Number(now.price) !== Number(p.price)) {
      console.log(`Product ${p.id}: price changed ${p.price} → ${now.price}. Putting it back.`);
      await sql("UPDATE products SET price = $1 WHERE id = $2", [p.price, p.id]);
    }
  }
  process.exit(0);
}

main();
