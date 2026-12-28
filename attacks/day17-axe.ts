// Day 17 · Break it: run an axe accessibility scan on five pages, the way a screen-reader user meets them.
// Usage: npm run attack:day17-axe   (uses your dev server; logs in as the checker for cart and checkout)
import { start } from "./lib";
import { openBrowser } from "../checks/lib/browser";
import { ACCOUNTS } from "../checks/lib/http";
import { BASE_URL } from "../checks/lib/target";

async function main() {
  start("Day 17 · axe scan");
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const browser = await openBrowser();
  // axe needs a page from its own context; browser.newPage() makes it stop with an error.
  const context = await browser.newContext({ viewport: { width: 360, height: 780 } });
  const page = await context.newPage();
  const scan = async (path: string) => {
    await page.goto(BASE_URL + path, { waitUntil: "networkidle" });
    const { violations } = await new AxeBuilder({ page }).analyze();
    const serious = violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    console.log(`${path}: ${serious.length} critical/serious problem types, page is ${wide} px wide at 360 px`);
    for (const v of serious) console.log(`  - [${v.impact}] ${v.help} (${v.nodes.length}×)`);
  };
  await scan("/login");
  await page.locator('input[type="email"], input[name="email"]').first().fill(ACCOUNTS.checker.email);
  await page.locator('input[type="password"]').first().fill(ACCOUNTS.checker.password);
  await page.locator('input[type="password"]').first().press("Enter");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15000 }).catch(() => {});
  for (const path of ["/", "/products/1", "/cart", "/checkout"]) await scan(path);
  await browser.close();
  process.exit(0);
}

main();
