// Day 1 · Your code is not private (Secrets & environment variables)
// Check passes when: No secrets in the client bundle or git history; bad input, no login and a
// missing item return 400, 401 and 404; your deployed site loads.
import fs from "fs";
import { parse } from "dotenv";
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, request } from "./lib/http";
import { browserFiles, ensureFreshBuild, fullGitHistory, isGitRepo } from "./lib/files";
import { keyStillWorks } from "./lib/mocks";

const SECRET_KEY_PATTERN = /sk-[A-Za-z0-9_-]{16,}/g;

// Values of server-only secrets from your env files (anything that looks like a key, token or password).
function serverSecretValues() {
  const vars: Record<string, string> = {};
  for (const file of [".env.example", ".env", ".env.local"]) {
    if (fs.existsSync(file)) Object.assign(vars, parse(fs.readFileSync(file)));
  }
  const publicValues = new Set(Object.entries(vars).filter(([k]) => k.startsWith("NEXT_PUBLIC_")).map(([, v]) => v));
  return Object.entries(vars)
    .filter(([name, value]) => /KEY|SECRET|TOKEN|PASSWORD|DATABASE_URL|DIRECT_URL/i.test(name))
    .filter(([name, value]) => !name.startsWith("NEXT_PUBLIC_") && value.length >= 8 && !publicValues.has(value))
    .map(([name, value]) => ({ name, value }));
}

const check: DayCheck = {
  day: 1,
  title: "Your code is not private",
  items: [
    {
      title: "No secret keys in the JavaScript that browsers download",
      hint: "Search the browser files for \"sk-\". Move every call that needs a key to a server route, and never put a secret in a NEXT_PUBLIC_ variable.",
      async run() {
        if (!ensureFreshBuild()) return fail("npm run build failed. Run it yourself to see the error.");
        const found: string[] = [];
        const secrets = serverSecretValues();
        for (const file of browserFiles()) {
          const text = fs.readFileSync(file, "utf8");
          for (const match of text.match(SECRET_KEY_PATTERN) ?? []) found.push(`a key starting ${match.slice(0, 16)}...`);
          for (const s of secrets) if (text.includes(s.value)) found.push(`the value of ${s.name}`);
        }
        const unique = [...new Set(found)];
        return unique.length ? fail(`Found in browser files: ${unique.join(", ")}.`) : pass();
      },
    },
    {
      title: "No working secret keys anywhere in git history",
      hint: "Deleting a commit does not help: bots copy keys within minutes. Rotate every key that was ever committed (mock console: http://localhost:4000/console) and put the new keys only in .env.local.",
      async run() {
        if (!isGitRepo()) return fail("This folder is not a git repository.");
        const keys = [...new Set(fullGitHistory().match(SECRET_KEY_PATTERN) ?? [])];
        const live = [];
        for (const key of keys) if (await keyStillWorks(key)) live.push(key.slice(0, 18) + "...");
        return live.length ? fail(`These committed keys still work: ${live.join(", ")}`) : pass();
      },
    },
    {
      title: "Bad input gets 400 (POST /api/cart with qty -5)",
      hint: "When the input is wrong, return status 400, not 200 with an error message.",
      async run() {
        const session = await loginAs("checker");
        const reply = await request("/api/cart", { method: "POST", body: { productId: "abc", qty: -5 }, session });
        return reply.status === 400 ? pass() : fail(`Got status ${reply.status}.`);
      },
    },
    {
      title: "No login gets 401 (GET /api/me/orders without logging in)",
      hint: "Check for a logged-in user first and return 401 if there is none, instead of crashing with 500.",
      async run() {
        const reply = await request("/api/me/orders");
        return reply.status === 401 ? pass() : fail(`Got status ${reply.status}.`);
      },
    },
    {
      title: "A missing item gets 404 (GET /api/products/999999)",
      hint: "If the database returns nothing, return 404 instead of 200 with null.",
      async run() {
        const reply = await request("/api/products/999999");
        return reply.status === 404 ? pass() : fail(`Got status ${reply.status}.`);
      },
    },
    {
      title: "Your deployed site loads (DEPLOY_URL)",
      hint: "Deploy your fork on Vercel (SETUP.md, \"Day 1: deploy to Vercel\"), then set DEPLOY_URL=https://<your-app>.vercel.app in .env.local.",
      async run() {
        const url = process.env.DEPLOY_URL;
        if (!url) return fail("DEPLOY_URL isn't set in .env.local.");
        if (!/^https:\/\//.test(url)) return fail(`DEPLOY_URL is ${url}; it must start with https://.`);
        const res = await fetch(url, { signal: AbortSignal.timeout(30000) }).catch(() => null);
        return res?.ok ? pass() : fail(`${url} answered ${res ? `with status ${res.status}` : "nothing"}.`);
      },
    },
  ],
};

export default check;
