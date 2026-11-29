// Day 17 · Break it: run Lighthouse in mobile mode against a production build of the home page.
// Usage: npm run attack:day17-lighthouse
import { start } from "./lib";
import { buildOnce, startNext } from "../checks/lib/servers";

async function main() {
  start("Day 17 · Lighthouse (mobile)");
  console.log("Building and starting a production copy on port 3100...");
  buildOnce();
  const server = await startNext(3100);
  const { default: lighthouse } = await import("lighthouse");
  const chromeLauncher = await import("chrome-launcher");
  const { chromium } = await import("playwright");
  const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox"] });
  const result = await lighthouse(`${server.url}/`, { port: chrome.port, onlyCategories: ["performance"], logLevel: "error", output: "json" });
  const lhr = result!.lhr;
  const audit = (id: string) => lhr.audits[id]?.displayValue ?? "-";
  console.log(`Performance score: ${Math.round((lhr.categories.performance.score ?? 0) * 100)} / 100 (target 85)`);
  console.log(`Largest Contentful Paint: ${audit("largest-contentful-paint")}`);
  console.log(`Total page weight: ${audit("total-byte-weight")}`);
  console.log(`JavaScript boot-up time: ${audit("bootup-time")}`);
  const opportunities = Object.values(lhr.audits)
    .filter((a) => a.details?.type === "opportunity" && (a.score ?? 1) < 0.9)
    .map((a) => `  - ${a.title}${a.displayValue ? ` (${a.displayValue})` : ""}`);
  if (opportunities.length) console.log(`\nBiggest problems:\n${opportunities.join("\n")}`);
  chrome.kill();
  await server.stop();
  process.exit(0);
}

main();
