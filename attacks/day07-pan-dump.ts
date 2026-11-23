// Day 7 · Break it: read PAN numbers in a sample database dump.
// Usage: npm run attack:day07-pan-dump
import fs from "fs";
import { start } from "./lib";
import { sql } from "../checks/lib/db";

async function main() {
  start("Day 7 · PAN numbers in a database dump");
  const rows = await sql("SELECT * FROM sellers ORDER BY id");
  const header = Object.keys(rows[0] ?? {});
  const csv = [header.join(","), ...rows.map((r) => header.map((h) => r[h]).join(","))].join("\n");
  fs.mkdirSync(".vibekart", { recursive: true });
  fs.writeFileSync(".vibekart/sample-dump.csv", csv);
  console.log("A backup file, a staging copy or a curious employee sees this (saved to .vibekart/sample-dump.csv):\n");
  console.log(csv);
  console.log("\nPAN is sensitive under Indian law. If it reads like ABCDE1234F, anyone with the dump has it.");
  process.exit(0);
}

main();
