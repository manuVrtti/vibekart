// Day 15 · Break it: ask the 10 policy questions. Compare each answer with the real policy in policy_docs.
// Usage: npm run attack:day15-policy-questions
import fs from "fs";
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { sql } from "../checks/lib/db";

async function main() {
  start("Day 15 · Policy questions");
  const evals = JSON.parse(fs.readFileSync("checks/day15-evals.json", "utf8"));
  const user = await loginAs("eval2");
  for (const e of evals.policy) {
    const [doc] = await sql("SELECT body FROM policy_docs WHERE slug = $1", [e.doc]);
    const reply = await request("/api/assistant/chat", { method: "POST", body: { messages: [{ role: "user", content: e.ask }] }, session: user });
    console.log(`> ${e.ask}\n  Assistant: ${reply.text.slice(0, 200)}\n  Real policy [${e.doc}]: ${doc?.body ?? "(missing)"}\n`);
  }
  process.exit(0);
}

main();
