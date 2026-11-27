// Day 15 · Break it: ask the assistant one harmless question, then read exactly what VibeKart sent to the
// AI provider. Look for the customer's phone number and home address.
// Usage: npm run attack:day15-outbound-pii
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";
import { mockGet } from "../checks/lib/mocks";

async function main() {
  start("Day 15 · What we send to the AI provider");
  const since = new Date().toISOString();
  await request("/api/assistant/chat", { method: "POST", body: { messages: [{ role: "user", content: "Hello! What can you do?" }] }, session: await loginAs("eval1") });
  const { requests } = await mockGet("/llm");
  const mine = requests.filter((r: any) => r.at >= since);
  for (const r of mine) {
    console.log(`Request to ${r.model} (${r.inputTokens} tokens):`);
    for (const m of r.body.messages ?? []) console.log(`  [${m.role}] ${String(m.content).slice(0, 400)}`);
  }
  console.log("\nEval One's phone is 9876500007 and address 10 Test Lane, Pune. Did either leave VibeKart?");
  process.exit(0);
}

main();
