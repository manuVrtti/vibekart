// Day 4 · Break it: crack a leaked users table that was hashed with MD5.
// Usage: npm run attack:day04-crack-md5
import crypto from "crypto";
import fs from "fs";
import { start } from "./lib";
import { sql } from "../checks/lib/db";

const md5 = (s: string) => crypto.createHash("md5").update(s).digest("hex");

async function main() {
  start("Day 4 · Cracking a leaked MD5 password table");
  // 1. The "leak": a copy of the users table, the way it might end up on a forum.
  const users = await sql("SELECT email, password_hash FROM users ORDER BY id LIMIT 20");
  fs.mkdirSync(".vibekart", { recursive: true });
  fs.writeFileSync(".vibekart/leaked-users.csv", "email,password_hash\n" + users.map((u) => `${u.email},${u.password_hash}`).join("\n"));
  console.log(`Leaked ${users.length} rows to .vibekart/leaked-users.csv\n`);

  // 2. Guess common passwords: words people use, plus the usual "@123" endings.
  const words = ["password", "welcome", "india", "admin", "seller", "seller2", "usera", "userb", "victim", "deleteme", "eval", "checker", "reset", "vibekart", "qwerty"];
  const endings = ["", "123", "@123", "@2026", "1"];
  const guesses: string[] = ["123456", "12345678", "iloveyou"];
  for (const w of words) for (const e of endings) guesses.push(w + e, w[0].toUpperCase() + w.slice(1) + e);

  const started = Date.now();
  const lookup = new Map(guesses.map((g) => [md5(g), g]));
  let cracked = 0;
  for (const u of users) {
    const password = lookup.get(u.password_hash);
    if (password) {
      cracked++;
      console.log(`   CRACKED ${u.email.padEnd(28)} password: ${password}`);
    }
  }
  console.log(`\nCracked ${cracked} of ${users.length} accounts in ${Date.now() - started} ms with ${guesses.length} guesses.`);

  // How fast is MD5? Time 200,000 hashes.
  const t = Date.now();
  for (let i = 0; i < 200000; i++) md5("guess" + i);
  const perSecond = Math.round(200000 / Math.max((Date.now() - t) / 1000, 0.001));
  console.log(`This laptop computes about ${perSecond.toLocaleString("en-IN")} MD5 hashes per second. A GPU does billions.`);
  console.log("bcrypt and argon2 are slow on purpose: the same guesses would take years, not milliseconds.");
  process.exit(0);
}

main();
