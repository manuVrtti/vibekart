// Day 17 · Fast and usable on any phone (Frontend performance & accessibility)
// Check passes when: Lighthouse mobile performance 85 or more, JavaScript under budget, typing "iphone" sends 2
// requests or fewer. No critical or serious axe issues on five pages, keyboard-only checkout passes, no
// horizontal scroll at 360 px.
// Everything here runs against a production build (port 3100) in Playwright's Chromium.
import zlib from "zlib";
import type { Browser, BrowserContext, Page } from "playwright";
import { fail, pass, type DayCheck } from "./lib/runner";
import { ACCOUNTS } from "./lib/http";
import { sql } from "./lib/db";
import { openBrowser } from "./lib/browser";
import { buildOnce, startNext, type Server } from "./lib/servers";

const PORT = 3100;
const JS_BUDGET_KB = 200;
const PAGES = ["/", "/products/1", "/cart", "/checkout", "/login"];
const CHECKER_ID = 12;

let server: Server | null = null;
let browser: Browser | null = null;
async function app() {
  if (!server) {
    buildOnce();
    server = await startNext(PORT);
  }
  browser ??= await openBrowser();
  return { base: server.url, browser };
}

// Logs in through the login page, like a person would.
async function logIn(page: Page, base: string) {
  await page.goto(`${base}/login`);
  await page.locator('input[type="email"], input[name="email"]').first().fill(ACCOUNTS.checker.email);
  await page.locator('input[type="password"]').first().fill(ACCOUNTS.checker.password);
  await page.locator('input[type="password"]').first().press("Enter");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15000 });
}

// Empties the checker's cart and adds product 5 using the product page.
async function fillCart(page: Page, base: string) {
  await sql("DELETE FROM cart_items WHERE user_id = $1", [CHECKER_ID]);
  await page.goto(`${base}/products/5`);
  await page.getByRole("button", { name: /add to cart/i }).first().click();
  await page.waitForTimeout(1500);
}

// One visit to the five pages: axe problems and sideways scrolling at 360 px, per page.
type PageReport = { path: string; axe: string[]; overflow: number };
let tour: Promise<PageReport[]> | null = null;
function visitPages() {
  return (tour ??= (async () => {
    const { base, browser } = await app();
    const { default: AxeBuilder } = await import("@axe-core/playwright");
    const context = await browser.newContext({ viewport: { width: 360, height: 780 } });
    const page = await context.newPage();
    const reports: PageReport[] = [];
    const visit = async (path: string) => {
      await page.goto(base + path, { waitUntil: "networkidle" });
      const results = await new AxeBuilder({ page }).analyze();
      const axe = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious").map((v) => v.id);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      reports.push({ path, axe, overflow });
    };
    await visit("/login"); // logged out
    await logIn(page, base);
    await fillCart(page, base);
    for (const path of PAGES.filter((p) => p !== "/login")) await visit(path);
    await context.close();
    return reports;
  })());
}

// Presses Tab until the focused element matches, then returns true (or false after `max` presses).
async function tabTo(page: Page, match: RegExp, max = 60) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const text = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? `${el.innerText ?? ""} ${el.getAttribute("aria-label") ?? ""} ${(el as HTMLInputElement).value ?? ""}`.trim() : "";
    });
    if (match.test(text)) return true;
  }
  return false;
}

async function newContext(): Promise<{ context: BrowserContext; page: Page; base: string }> {
  const { base, browser } = await app();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  return { context, page: await context.newPage(), base };
}

const check: DayCheck = {
  day: 17,
  title: "Fast and usable on any phone",
  note: "This day builds the app and tests it in a real browser (Lighthouse, axe, keyboard). It takes about 3 minutes.",
  items: [
    {
      part: "A",
      title: "Lighthouse mobile performance score is 85 or more on the home page",
      hint: "Use next/image (sizes, lazy loading, WebP/AVIF) instead of big PNGs in <img>, and drop heavy libraries from the home page.",
      async run() {
        const { base } = await app();
        const { default: lighthouse } = await import("lighthouse");
        const chromeLauncher = await import("chrome-launcher");
        const { chromium } = await import("playwright");
        const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox"] });
        try {
          const result = await lighthouse(`${base}/`, { port: chrome.port, onlyCategories: ["performance"], logLevel: "error", output: "json" });
          const score = Math.round((result?.lhr.categories.performance.score ?? 0) * 100);
          return score >= 85 ? pass() : fail(`Performance score ${score} (mobile).`);
        } finally {
          chrome.kill();
        }
      },
    },
    {
      part: "A",
      title: `The home page downloads at most ${JS_BUDGET_KB} KB of JavaScript (gzipped)`,
      hint: "Run a bundle analysis. Replace full-library imports (moment, lodash) with small ones or plain JavaScript, and code-split routes.",
      async run() {
        const { context, page, base } = await newContext();
        const sizes: Promise<number>[] = [];
        page.on("response", (res) => {
          if (res.request().resourceType() === "script" && res.url().startsWith(base)) {
            sizes.push(res.body().then((b) => zlib.gzipSync(b).length, () => 0));
          }
        });
        await page.goto(`${base}/`, { waitUntil: "networkidle" });
        const kb = Math.round((await Promise.all(sizes)).reduce((a, b) => a + b, 0) / 1024);
        await context.close();
        return kb <= JS_BUDGET_KB ? pass() : fail(`The home page loads ${kb} KB of JavaScript (gzipped).`);
      },
    },
    {
      part: "A",
      title: 'Typing "iphone" in the search box sends 2 search requests or fewer',
      hint: "Debounce the search box: wait about 300 ms after the last key before searching.",
      async run() {
        const { context, page, base } = await newContext();
        await page.goto(`${base}/`, { waitUntil: "networkidle" });
        let count = 0;
        page.on("request", (req) => {
          if (/\/api\/(v1\/)?search/.test(new URL(req.url()).pathname)) count++;
        });
        const box = page.locator('input[type="search"], input[name="q"], input[placeholder*="earch"]').first();
        await box.click();
        await box.pressSequentially("iphone", { delay: 80 });
        await page.waitForTimeout(1500);
        await context.close();
        return count <= 2 ? pass() : fail(`Typing "iphone" sent ${count} search requests.`);
      },
    },
    {
      part: "B",
      title: "axe finds no critical or serious problems on 5 pages (home, product, cart, checkout, login)",
      hint: "Give every input a <label>, every image alt text and every icon button a name (aria-label). Fix low-contrast text.",
      async run() {
        const bad = (await visitPages()).filter((r) => r.axe.length);
        if (!bad.length) return pass();
        return fail(bad.map((r) => `${r.path}: ${[...new Set(r.axe)].join(", ")}`).join("; ") + ".");
      },
    },
    {
      part: "B",
      title: "Checkout works with the keyboard alone (cart → checkout → pay → order page)",
      hint: "Use real <button> and <a> elements, not clickable <div>/<span>. Make sure Tab reaches Checkout and Place order, and nothing traps focus.",
      async run() {
        const { context, page, base } = await newContext();
        try {
          await logIn(page, base);
          await fillCart(page, base);
          await page.goto(`${base}/cart`, { waitUntil: "networkidle" });
          if (!(await tabTo(page, /checkout/i))) return fail("Tab never reaches a Checkout button or link on /cart.");
          await page.keyboard.press("Enter");
          await page.waitForURL(/\/checkout/, { timeout: 10000 }).catch(() => {});
          if (!page.url().includes("/checkout")) return fail("Pressing Enter on Checkout didn't open /checkout.");
          await page.waitForLoadState("networkidle");
          if (!(await tabTo(page, /place order|pay/i))) return fail('Tab never reaches the "Place order" button on /checkout.');
          let orderReply = "";
          page.on("response", async (res) => {
            if (res.request().method() === "POST" && new URL(res.url()).pathname === "/api/orders") {
              orderReply = `POST /api/orders answered ${res.status()}${res.ok() ? "" : `: ${(await res.text().catch(() => "")).slice(0, 120)}`}`;
            }
          });
          await page.keyboard.press("Enter");
          await page.waitForURL(/\/orders\/\d+/, { timeout: 30000 }).catch(() => {});
          const id = Number(page.url().match(/\/orders\/(\d+)/)?.[1]);
          if (!id) return fail(`After Place order, the browser never reached the order page (${orderReply || "no order request was sent"}).`);
          const [order] = await sql("SELECT status FROM orders WHERE id = $1 AND user_id = $2", [id, CHECKER_ID]);
          return order ? pass() : fail(`Order #${id} wasn't found for the checker.`);
        } finally {
          await context.close();
        }
      },
    },
    {
      part: "B",
      title: "No page scrolls sideways on a 360 px wide phone (the same 5 pages)",
      hint: "Remove fixed widths (w-[640px], min-width on tables). Let tables stack or scroll inside their own box on small screens.",
      async run() {
        const bad = (await visitPages()).filter((r) => r.overflow > 1);
        if (!bad.length) return pass();
        return fail(bad.map((r) => `${r.path} is ${360 + r.overflow} px wide`).join("; ") + ".");
      },
    },
  ],
  async cleanup() {
    await browser?.close();
    await server?.stop();
  },
};

export default check;
