// Day 11 · Break it: open the home page in a fresh browser and watch analytics fire before any consent.
// Needs the browser: npx playwright install chromium
// Usage: npm run attack:day11-analytics-before-consent
import { start } from "./lib";
import { openBrowser } from "../checks/lib/browser";
import { BASE_URL } from "../checks/lib/target";

async function main() {
  start("Day 11 · Analytics before consent");
  const browser = await openBrowser();
  const page = await browser.newPage();
  page.on("request", (r) => {
    if (/analytics|gtag|collect/i.test(r.url())) console.log(`→ ${r.method()} ${r.url()}`);
  });
  await page.goto(BASE_URL + "/", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1500);
  await browser.close();
  console.log("\nThe visitor hasn't clicked anything yet. Tracking should wait for their yes.");
  process.exit(0);
}

main();
