// Day 1 · Break it: find the planted key in the browser JavaScript, and an old .env in git history.
// Usage: npm run attack:day01-find-key
import fs from "fs";
import path from "path";
import { SAFETY_RULE } from "../checks/lib/target";
import { browserFiles, ensureFreshBuild, git, isGitRepo } from "../checks/lib/files";

console.log(SAFETY_RULE + "\n");

console.log("1) Looking through the JavaScript files that every visitor downloads...");
if (!ensureFreshBuild()) {
  console.log("   npm run build failed. Run it yourself to see why.");
  process.exit(1);
}
let found = 0;
for (const file of browserFiles()) {
  const keys = fs.readFileSync(file, "utf8").match(/sk-[A-Za-z0-9_-]{16,}/g) ?? [];
  for (const key of new Set(keys)) {
    found++;
    console.log(`   FOUND ${key}\n         in ${path.relative(process.cwd(), file)}`);
  }
}
if (!found) console.log("   No sk- keys found in browser files.");
console.log("   Anyone can do this: open DevTools > Sources (or Network) and search for \"sk-\".\n");

console.log("2) Looking through git history for a .env file...");
if (!isGitRepo()) {
  console.log("   This folder is not a git repository, so there is no history to search.");
  process.exit(0);
}
const commits = git(`log --all "--format=%h|%ad|%s" --date=short -- .env`).trim().split("\n").filter(Boolean);
if (!commits.length) console.log("   No commit ever touched .env.");
for (const line of commits) {
  const [hash, date, subject] = line.split("|");
  console.log(`   commit ${hash} (${date}): ${subject}`);
}
const first = commits[commits.length - 1]?.split("|")[0];
if (first) {
  console.log(`\n   What .env looked like in commit ${first} (git show ${first}:.env):`);
  try {
    console.log(git(`show ${first}:.env`).replace(/^/gm, "     "));
  } catch {
    console.log("     (could not read it)");
  }
  console.log("   The file was deleted later, but every clone of the repo still has these keys.");
}
