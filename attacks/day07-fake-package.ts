// Day 7 · Break it: find the planted fake package.
// Usage: npm run attack:day07-fake-package
import fs from "fs";
import { start } from "./lib";

async function main() {
  start("Day 7 · Does every package really exist?");
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  const deps: Record<string, string> = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const [name, spec] of Object.entries(deps)) {
    const res = await fetch(`https://registry.npmjs.org/${name.replace("/", "%2F")}`, { headers: { accept: "application/vnd.npm.install-v1+json" } });
    const data = res.ok ? await res.json() : null;
    const note = !res.ok ? "NOT ON NPM" : spec.startsWith("file:") ? "installed from a local folder, not npm" : `on npm, last published ${String(data?.modified ?? "").slice(0, 10)}`;
    console.log(`   ${name.padEnd(32)} ${spec.padEnd(44)} ${note}`);
  }
  console.log("\nAn AI suggested a package name that doesn't exist. If an attacker registers that name, the next npm install runs their code.");
  process.exit(0);
}

main();
