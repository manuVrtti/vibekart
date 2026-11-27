// Day 16 · Break it: the AI provider's big model hangs for 30 seconds, then fails. What does the customer see?
// Usage: npm run attack:day16-outage
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { mockPost } from "../checks/lib/mocks";

async function main() {
  start("Day 16 · Provider outage");
  await mockPost("/llm/mode", { mode: "outage" });
  console.log("Fake provider: OUTAGE (vibe-large hangs 30 s then returns 503; vibe-small still works).");
  const started = performance.now();
  const reply = await request("/api/assistant/chat", {
    method: "POST",
    body: { messages: [{ role: "user", content: `Hello, are you there? (${Date.now()})` }] },
    session: await loginAs("eval2"),
    timeoutMs: 60000,
  }).catch((err) => err as Error);
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  await mockPost("/llm/mode", { mode: "normal" });
  if (reply instanceof Error) console.log(`No answer after ${seconds} s.`);
  else console.log(`After ${seconds} s: ${reply.status} ${reply.text.slice(0, 160)}`);
  console.log("Fake provider: back to normal.");
  process.exit(0);
}

main();
