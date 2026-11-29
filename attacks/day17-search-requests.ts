// Day 17 · Break it: type "iphone" in the search box and count the requests it sends.
// Usage: npm run attack:day17-search-requests   (uses your dev server)
import { start } from "./lib";
import { openBrowser } from "../checks/lib/browser";
import { BASE_URL } from "../checks/lib/target";

async function main() {
  start("Day 17 · Search requests");
  const browser = await openBrowser();
  const page = await browser.newPage();
  await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
  const requests: string[] = [];
  page.on("request", (req) => {
    if (/\/api\/(v1\/)?search/.test(new URL(req.url()).pathname)) requests.push(req.url());
  });
  const box = page.locator('input[type="search"], input[name="q"], input[placeholder*="earch"]').first();
  await box.click();
  await box.pressSequentially("iphone", { delay: 80 });
  await page.waitForTimeout(1500);
  requests.forEach((url) => console.log("  " + decodeURIComponent(url.replace(BASE_URL, ""))));
  console.log(`\nTyping 6 letters sent ${requests.length} search requests (target: 2 or fewer).`);
  await browser.close();
  process.exit(0);
}

main();
