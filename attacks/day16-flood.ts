// Day 16 · Break it: one free user (or a bot) sends 100 messages. Watch the fake provider's cost meter.
// Usage: npm run attack:day16-flood
import { start } from "./lib";
import { login, request } from "../checks/lib/http";
import { mockGet } from "../checks/lib/mocks";

async function main() {
  start("Day 16 · Flood");
  const stamp = Date.now();
  const email = `flood${stamp}@vibekart.test`;
  await request("/api/auth/signup", {
    method: "POST",
    body: { email, name: "Fiona Flood", password: "Flood@12345", phone: `97${String(stamp).slice(-8)}`, turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" },
    headers: { "cf-turnstile-response": "XXXX.DUMMY.TOKEN.XXXX" },
  });
  const session = await login(email, "Flood@12345");
  const before = await mockGet("/llm");
  const statuses: Record<number, number> = {};
  for (let batch = 0; batch < 10; batch++) {
    const replies = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        request("/api/assistant/chat", { method: "POST", body: { messages: [{ role: "user", content: `Message ${batch * 10 + i}: hi!` }] }, session }),
      ),
    );
    replies.forEach((r) => (statuses[r.status] = (statuses[r.status] ?? 0) + 1));
  }
  const after = await mockGet("/llm");
  console.log("Replies:", statuses);
  console.log(`Provider calls: ${after.calls - before.calls}. Cost: ₹${(after.costRupees - before.costRupees).toFixed(2)} for one free user.`);
  console.log("Now imagine 10,000 users. (Free plan limit: 20 messages a day.)");
  process.exit(0);
}

main();
