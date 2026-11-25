// Day 11 · Break it: a user asks to delete their account and to download their data.
// Usage: npm run attack:day11-delete-account
import { start } from "./lib";
import { login, request } from "../checks/lib/http";

async function main() {
  start("Day 11 · Delete my account / export my data");
  const email = `leaving${Date.now()}@vibekart.test`;
  await request("/api/auth/signup", { method: "POST", body: { email, name: "Leela Leaving", password: "Leaving@123", turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" } });
  const session = await login(email, "Leaving@123");
  const exported = await request("/api/me/export", { session });
  console.log(`GET /api/me/export → ${exported.status}`);
  const removed = await request("/api/me", { method: "DELETE", session });
  console.log(`DELETE /api/me → ${removed.status}`);
  console.log("\nUnder DPDP and GDPR, people can ask for both. Right now there is no way to do either.");
  process.exit(0);
}

main();
