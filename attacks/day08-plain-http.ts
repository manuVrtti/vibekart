// Day 8 · Break it: load VibeKart over plain HTTP.
// Usage: npm run attack:day08-plain-http
import { start } from "./lib";
import { request } from "../checks/lib/http";

async function main() {
  start("Day 8 · Plain HTTP");
  // Behind Vercel (or any proxy), the app learns the original protocol from x-forwarded-proto.
  const reply = await request("/login", { redirect: "manual", headers: { "x-forwarded-proto": "http" } });
  console.log(`A visitor on http:// (not https://) asks for /login → ${reply.status} ${reply.headers.get("location") ?? ""}`);
  console.log(`Strict-Transport-Security header: ${reply.headers.get("strict-transport-security") ?? "(none)"}`);
  console.log(reply.status === 200 ? "\nThe login page is served over plain HTTP: anyone on the same café Wi-Fi can read the password." : "");
  process.exit(0);
}

main();
