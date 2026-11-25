// Day 11 · Break it: send an OTP, then search the third-party log tool for phone numbers and codes.
// Usage: npm run attack:day11-pii-in-logs
import { start } from "./lib";
import { request } from "../checks/lib/http";
import { mockGet } from "../checks/lib/mocks";

async function main() {
  start("Day 11 · Personal data in the logs");
  const since = new Date().toISOString();
  await request("/api/auth/send-otp", { method: "POST", body: { phone: "9811122233" } });
  await new Promise((r) => setTimeout(r, 1500));
  const { lines } = await mockGet("/logs?since=");
  const leaks = lines.map((l: any) => String(l.line)).filter((l: string) => /\b\d{10}\b|\b\d{6}\b|@/.test(l));
  console.log(`The log tool holds ${lines.length} lines; ${leaks.length} contain a phone number, a code or an email. Latest:`);
  leaks.slice(-8).forEach((l: string) => console.log(`  ${l}`));
  console.log(`\n(Our test OTP went to 9811122233 at ${since}. The log tool's staff can read all of this.)`);
  process.exit(0);
}

main();
