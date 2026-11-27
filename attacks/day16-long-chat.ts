// Day 16 · Break it: a 200-message chat. How many tokens does each new message cost?
// Usage: npm run attack:day16-long-chat
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { mockGet } from "../checks/lib/mocks";

async function main() {
  start("Day 16 · Long chat");
  const since = new Date().toISOString();
  const history = Array.from({ length: 199 }, (_, i) => ({
    role: i % 2 ? "assistant" : "user",
    content: `Message ${i}: I am still comparing options and want to think about the colours, sizes and delivery dates a bit more.`,
  }));
  history.push({ role: "user", content: "What can you help me with?" });
  const reply = await request("/api/assistant/chat", { method: "POST", body: { messages: history }, session: await loginAs("eval1") });
  console.log(`Reply: ${reply.status} ${reply.text.slice(0, 120)}`);
  const { requests } = await mockGet("/llm");
  for (const r of requests.filter((x: any) => x.at >= since)) {
    console.log(`Request: ${r.body.messages?.length ?? 0} messages, ${r.inputTokens} input tokens, ₹${r.costRupees.toFixed(3)}`);
  }
  console.log("\nEvery new message re-sends the whole chat. Target: at most 4,000 input tokens per request.");
  process.exit(0);
}

main();
