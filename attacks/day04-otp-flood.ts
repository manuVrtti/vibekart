// Day 4 · Break it: tap "Send OTP" 10 times for one phone number and count the SMS bill.
// Usage: npm run attack:day04-otp-flood
import { start } from "./lib";
import { request } from "../checks/lib/http";
import { mockGet } from "../checks/lib/mocks";

async function main() {
  start("Day 4 · OTP flood on /api/auth/send-otp");
  const phone = "9876500099";
  const statuses = [];
  for (let i = 0; i < 10; i++) statuses.push((await request("/api/auth/send-otp", { method: "POST", body: { phone } })).status);
  const sms = await mockGet(`/sms?to=${phone}`);
  console.log(`Statuses: ${statuses.join(", ")}`);
  console.log(`SMS sent to ${phone}: ${sms.messages.length}. At about Rs. 0.25 each, a bot doing this all weekend costs real money.`);
  console.log("Open http://localhost:4000/console to see them.");
  process.exit(0);
}

main();
