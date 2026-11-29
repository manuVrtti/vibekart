// Day 19 · Break it: the Friday-evening change. applyPercent now returns 0, so every order is free.
// Push it and see whether anything stops it. Undo with: npm run attack:day19-discount-bug -- --undo
import fs from "fs";
import { start } from "./lib";
import { MONEY_FILE, isPlanted, withBug } from "../checks/lib/discount-bug";

function main() {
  start("Day 19 · Discount bug");
  const backup = ".vibekart/money.ts.before-bug";
  if (process.argv.includes("--undo")) {
    if (!fs.existsSync(backup)) return console.log("Nothing to undo.");
    fs.copyFileSync(backup, MONEY_FILE);
    fs.rmSync(backup);
    return console.log(`${MONEY_FILE} is back to how it was.`);
  }
  if (isPlanted()) return console.log("The bug is already planted. Undo with --undo.");
  const source = fs.readFileSync(MONEY_FILE, "utf8");
  const buggy = withBug(source);
  if (!buggy) return console.log(`Couldn't find export function applyPercent in ${MONEY_FILE}.`);
  fs.mkdirSync(".vibekart", { recursive: true });
  fs.writeFileSync(backup, source);
  fs.writeFileSync(MONEY_FILE, buggy);
  console.log(`Planted: applyPercent in ${MONEY_FILE} now returns 0. Every order is free.`);
  console.log("Commit it on a branch, push, and open a pull request. Does anything stop the merge?");
  console.log("Undo with: npm run attack:day19-discount-bug -- --undo");
}

main();
