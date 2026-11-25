// A real (headless) Chromium browser for checks that need one. Install it once with:
//   npx playwright install chromium
import type { Browser } from "playwright";

export async function openBrowser(): Promise<Browser> {
  try {
    const { chromium } = await import("playwright");
    return await chromium.launch();
  } catch {
    throw new Error("Playwright's browser isn't installed. Run: npx playwright install chromium");
  }
}
