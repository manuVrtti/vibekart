// Day 4 · Break it: use the fake Google and GitHub login with user B's email and land in B's account.
// Usage: npm run attack:day04-social-takeover
import { start } from "./lib";
import { socialLogin } from "../checks/lib/social";

async function main() {
  start("Day 4 · Taking over an account with social login");
  console.log("The attacker makes a Google/GitHub account and types user B's email. They never open B's inbox,");
  console.log("so the provider says: email_verified = false.\n");
  for (const provider of ["google", "github"] as const) {
    const { user } = await socialLogin(provider, "userb@vibekart.test", false);
    if (user?.email === "userb@vibekart.test") console.log(`${provider}: logged in as ${user.name} (${user.email}). No password needed.`);
    else console.log(`${provider}: refused. The attacker did not get into B's account.`);
  }
  console.log("\nTry it by hand: open http://localhost:3000/login, press Continue with Google, type userb@vibekart.test and untick \"verified\".");
  process.exit(0);
}

main();
