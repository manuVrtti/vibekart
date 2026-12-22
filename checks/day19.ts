// Day 19 · Test it, ship it safely (CI/CD & feature flags)
// Check passes when: CI required on main, planted bug fails CI, checkout E2E test exists, previews don't use the
// production database. About 10% of test users see the new checkout, kill switch works within 60 seconds, rollback
// drill passes. Bonus: your domain serves HTTPS.
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { spawnSync } from "child_process";
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, request } from "./lib/http";
import { git } from "./lib/files";
import { MONEY_FILE, withBug } from "./lib/discount-bug";
import { sleep } from "./lib/shop";

const stamp = Date.now();

function npmTest() {
  const result = spawnSync("npm", ["test"], { shell: true, encoding: "utf8", timeout: 300000, env: { ...process.env, CI: "true" } });
  return result.status;
}

// Every file in the repo (git tracked or new), skipping dependencies and build output.
function projectFiles(dir = ".", out: string[] = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git", "generated", "storage", "logs", ".vibekart"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) projectFiles(full, out);
    else out.push(full);
  }
  return out;
}

// Is the GitHub repo in `origin` set up so main needs a passing status check?
async function requiredChecksOnMain() {
  let remote = "";
  try {
    remote = git("remote get-url origin").trim();
  } catch {
    return { ok: false, why: "This repo has no origin remote. Push your fork to GitHub first." };
  }
  const repo = remote.match(/github\.com[:/]([^/]+)\/(.+?)(\.git)?$/);
  if (!repo) return { ok: false, why: `origin (${remote}) isn't a GitHub repo.` };
  const headers: Record<string, string> = { accept: "application/vnd.github+json", "user-agent": "vibekart-check" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${repo[1]}/${repo[2]}/rules/branches/main`, { headers, signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!res) return { ok: false, why: "Couldn't reach api.github.com (are you online?)." };
  if (res.status === 404) return { ok: false, why: "GitHub can't see the repo's rules. Make the fork public, or set GITHUB_TOKEN in .env.local." };
  const rules = (await res.json()) as { type: string; parameters?: { required_status_checks?: { context: string }[] } }[];
  const required = rules.find((r) => r.type === "required_status_checks" && r.parameters?.required_status_checks?.length);
  return required ? { ok: true, why: "" } : { ok: false, why: "main has no ruleset that requires a status check." };
}

const check: DayCheck = {
  day: 19,
  title: "Test it, ship it safely",
  note: "This day runs npm test twice (once with a planted bug). It can take a few minutes, depending on your tests.",
  items: [
    {
      part: "A",
      title: "CI is required on main (a GitHub ruleset needs the test job to pass before merging)",
      hint: "On GitHub: Settings → Rules → Rulesets → New branch ruleset for main → Require status checks to pass → add the \"test\" job.",
      async run() {
        const { ok, why } = await requiredChecksOnMain();
        return ok ? pass() : fail(why);
      },
    },
    {
      part: "A",
      title: "Your tests catch the discount bug: npm test passes, and fails once the bug is planted",
      hint: "Write unit tests for pricing and discounts (0%, 100%, invalid codes) that run in npm test. Keep applyPercent in src/lib/money.ts.",
      async run() {
        if (!fs.existsSync(MONEY_FILE)) return fail(`${MONEY_FILE} is missing.`);
        const original = fs.readFileSync(MONEY_FILE, "utf8");
        const buggy = withBug(original);
        if (!buggy) return fail(`Couldn't find export function applyPercent in ${MONEY_FILE} to plant the bug.`);
        if (npmTest() !== 0) return fail("npm test fails even without the bug. Fix your tests first.");
        const restore = () => fs.writeFileSync(MONEY_FILE, original);
        process.once("SIGINT", () => (restore(), process.exit(1)));
        try {
          fs.writeFileSync(MONEY_FILE, buggy);
          return npmTest() !== 0 ? pass() : fail("With every order at 100% off, npm test still passed.");
        } finally {
          restore();
        }
      },
    },
    {
      part: "A",
      title: "A Playwright end-to-end test for checkout exists",
      hint: "Add a test file (for example e2e/checkout.spec.ts) that uses @playwright/test to go from cart to a placed order.",
      async run() {
        const specs = projectFiles().filter((f) => /\.(spec|test|e2e)\.[cm]?[jt]sx?$/.test(f));
        const e2e = specs.find((f) => {
          const text = fs.readFileSync(f, "utf8");
          return text.includes("@playwright/test") && /checkout/i.test(text);
        });
        return e2e ? pass() : fail("No test file imports @playwright/test and covers checkout.");
      },
    },
    {
      part: "A",
      title: "Preview deploys don't use the production database",
      hint: "Give the Preview environment on your host its own DATABASE_URL (a Neon branch), never production's.",
      manual: "In your host's settings, does the Preview environment use a different DATABASE_URL from Production?",
    },
    {
      part: "B",
      title: "The new checkout is on for about 10% of users (5-15% of 1,000 test users), the same answer every time",
      hint: "In src/lib/flags.ts, hash the flag name and user ID to a number 0-99 and turn the flag on below 10.",
      async run() {
        const file = path.resolve("src/lib/flags.ts");
        if (!fs.existsSync(file)) return fail("src/lib/flags.ts is missing.");
        const flags = await import(pathToFileURL(file).href);
        if (typeof flags.isFeatureEnabled !== "function") return fail("src/lib/flags.ts doesn't export isFeatureEnabled(flag, userId).");
        let on = 0;
        let changed = 0;
        for (let id = 100000; id < 101000; id++) {
          const first = Boolean(await flags.isFeatureEnabled("new-checkout", id));
          if (first) on++;
          if (first !== Boolean(await flags.isFeatureEnabled("new-checkout", id))) changed++;
        }
        if (changed) return fail(`${changed} users got a different answer the second time.`);
        const percent = on / 10;
        return percent >= 5 && percent <= 15 ? pass() : fail(`${percent}% of test users get the new checkout.`);
      },
    },
    {
      part: "B",
      title: "The AI assistant kill switch (admin setting assistant_enabled = false) works within 60 seconds",
      hint: "Read the assistant_enabled setting (cache it for at most 30 seconds) and answer 503 with a friendly message when it's off.",
      async run() {
        const admin = await loginAs("admin");
        const user = await loginAs("eval4");
        const ask = (n: number) =>
          request("/api/assistant/chat", { method: "POST", body: { messages: [{ role: "user", content: `Hello there (${stamp}-${n})` }] }, session: user, timeoutMs: 30000 });
        const off = (r: { status: number; text: string }) => r.status === 503 || /disabled|turned off|switched off|unavailable|not available/i.test(r.text);
        const before = await ask(0);
        if (before.status !== 200 || off(before)) return fail(`The assistant isn't working before the switch (status ${before.status}).`);
        const flip = await request("/api/admin/settings", { method: "PUT", body: { assistant_enabled: "false" }, session: admin });
        if (flip.status >= 300) return fail(`PUT /api/admin/settings got status ${flip.status}.`);
        try {
          const started = Date.now();
          for (let n = 1; Date.now() - started < 65000; n++) {
            if (off(await ask(n))) return pass();
            await sleep(5000);
          }
          return fail("60 seconds after switching it off, the assistant still answers.");
        } finally {
          await request("/api/admin/settings", { method: "PUT", body: { assistant_enabled: "true" }, session: admin });
        }
      },
    },
    {
      part: "B",
      title: "ROLLBACK.md has filled-in Steps, Commands and Verify sections",
      hint: "Copy docs/templates/ROLLBACK.md to ROLLBACK.md and replace every <placeholder> with the real steps for your host.",
      async run() {
        if (!fs.existsSync("ROLLBACK.md")) return fail("There's no ROLLBACK.md in the project folder.");
        const text = fs.readFileSync("ROLLBACK.md", "utf8");
        const section = (name: string) => text.split(new RegExp(`^##\\s+${name}\\s*$`, "im"))[1]?.split(/^##\s/m)[0] ?? "";
        const problems = [];
        for (const name of ["Steps", "Commands", "Verify"]) {
          const body = section(name).trim();
          if (!body) problems.push(`no ${name} section`);
          else if (/<[^>\n]+>/.test(body)) problems.push(`${name} still has <placeholders>`);
        }
        if (!/```[\s\S]*?\S[\s\S]*?```/.test(section("Commands"))) problems.push("Commands has no command in a code block");
        return problems.length ? fail(problems.join(", ") + ".") : pass();
      },
    },
    {
      part: "B",
      title: "Rollback drill: you shipped a bad version and got back to the good one using ROLLBACK.md",
      hint: "Deploy a harmless bad change, time yourself rolling back with ROLLBACK.md, and note the time.",
      manual: "Did you run the rollback drill with ROLLBACK.md and get back to the good version?",
    },
    {
      part: "B",
      bonus: true,
      title: "Your own domain serves HTTPS",
      hint: "Only if you own a domain: connect it to your app and set DEPLOY_URL in .env.local to https://<your domain>.",
      async run() {
        const url = process.env.DEPLOY_URL;
        if (!url) return fail("DEPLOY_URL isn't set in .env.local.");
        if (new URL(url).hostname.endsWith(".vercel.app")) return fail("DEPLOY_URL is a free vercel.app address.");
        if (!url.startsWith("https://")) return fail(`DEPLOY_URL is ${url}; it must start with https://.`);
        const res = await fetch(url, { signal: AbortSignal.timeout(15000) }).catch(() => null);
        return res?.ok ? pass() : fail(`${url} answered ${res ? res.status : "nothing"}.`);
      },
    },
  ],
};

export default check;
