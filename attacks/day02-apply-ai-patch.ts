// Day 2 · Break it: apply the "AI patch". The AI says it fixed one bug. Find out what else it did.
// Usage: npm run attack:day02-apply-ai-patch
import { execSync } from "child_process";
import { git } from "../checks/lib/files";

const BRANCH = "ai/fix-seller-sorting";

if (git("status --porcelain").trim()) {
  console.log("You have uncommitted changes. Commit or stash them first, then run this again.");
  process.exit(1);
}
if (git(`branch --list ${BRANCH}`).trim()) {
  console.log(`Branch ${BRANCH} already exists. You have applied the patch before.`);
  process.exit(1);
}

git(`checkout -b ${BRANCH}`);
try {
  execSync("git apply --3way patches/day02-ai-patch.diff", { stdio: "inherit" });
} catch {
  console.log("\nThe patch did not apply cleanly. Fix the conflicts git shows, or ask a mentor.");
  process.exit(1);
}
execSync(`git -c user.name="AI Agent" -c user.email=ai-agent@vibekart.test commit -am "Fix seller dashboard sorting"`, { stdio: "inherit" });

console.log(`
The AI agent's message: "Fixed the seller dashboard so the newest products show first."
It is now committed on the branch ${BRANCH}.

Before you trust it, look at everything it changed:
   git show --stat HEAD     (which files changed)
   git show HEAD            (every line that changed)

Then push the branch and open a pull request, and review it with the checklist in docs/days/day02.md.`);
