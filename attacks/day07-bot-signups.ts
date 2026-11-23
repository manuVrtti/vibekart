// Day 7 · Break it: a script that creates 30 accounts in a few seconds.
// Usage: npm run attack:day07-bot-signups
import { start } from "./lib";
import { request, setClientIp } from "../checks/lib/http";
import { sql } from "../checks/lib/db";

async function main() {
  start("Day 7 · Bot signups");
  setClientIp("203.0.113.77");
  const started = Date.now();
  let created = 0;
  for (let i = 0; i < 30; i++) {
    const reply = await request("/api/auth/signup", { method: "POST", body: { email: `bot-${Date.now()}-${i}@spam.example`, name: "Bot", password: "Bot@12345" } });
    if (reply.status < 300) created++;
  }
  console.log(`Created ${created} of 30 accounts in ${Date.now() - started} ms. Nothing asked if we were human.`);
  await sql("DELETE FROM users WHERE email LIKE 'bot-%@spam.example'").catch(() => {});
  console.log("(Deleted them again.)");
  process.exit(0);
}

main();
