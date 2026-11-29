// Day 20 · Watch it, fix it when it breaks (Monitoring & incident response)
// Check passes when: Your alert fires within 5 minutes of each failure, logs are JSON with request IDs, you name what
// broke. Readiness fails during the outage, your alert arrives, status page updated within 10 minutes, postmortem
// complete.
import fs from "fs";
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, request } from "./lib/http";
import { mockGet } from "./lib/mocks";
import { sleep } from "./lib/shop";
import { buildOnce, startNext, type Server } from "./lib/servers";
import { startDbProxy } from "./lib/db-proxy";

const SECTIONS = ["Summary", "Impact", "Timeline", "Root cause", "What went well", "Action items"];

let server: Server | null = null;
let proxy: Awaited<ReturnType<typeof startDbProxy>> | null = null;

const status = (url: string) =>
  fetch(url, { signal: AbortSignal.timeout(3000) }).then(
    (r) => r.status,
    () => 0,
  );

const check: DayCheck = {
  day: 20,
  title: "Watch it, fix it when it breaks",
  note: "Part B starts its own copy of the app (port 3300) and cuts its database connection. This day takes about a minute.",
  items: [
    {
      part: "A",
      title: "Your alert fires within 5 minutes of each failure",
      hint: "Alert on error rate over 2% for 5 minutes and p95 over 1.5 s. Test it with npm run attack:day20-hidden-failures.",
      manual: "During npm run attack:day20-hidden-failures, did an alert reach you within 5 minutes of each failure?",
    },
    {
      part: "A",
      title: "Log lines are JSON with a request ID (5 requests, every new line in the log tool)",
      hint: "Use one logger that writes JSON: { level, msg, requestId, route, userId, durationMs }. Make a request ID per request (or read x-request-id).",
      async run() {
        const since = new Date().toISOString();
        const checker = await loginAs("checker");
        await request("/api/products?page=1");
        await request("/api/products/1");
        await request("/api/orders/abc", { session: checker });
        await request("/api/auth/me", { session: checker });
        await request("/api/auth/login", { method: "POST", body: { email: "nobody@vibekart.test", password: "wrong-password" } });
        await sleep(3000);
        const { lines } = (await mockGet(`/logs?since=${encodeURIComponent(since)}`)) as { lines: { line: string }[] };
        if (!lines.length) return fail("The log tool received no lines for 5 requests. Log each request.");
        const bad = lines.filter(({ line }) => {
          try {
            const data = JSON.parse(line);
            return !(data && typeof data === "object" && (typeof data.requestId === "string" || typeof data.requestId === "number") && String(data.requestId));
          } catch {
            return true;
          }
        });
        if (!bad.length) return pass();
        return fail(`${bad.length} of ${lines.length} lines aren't JSON with a requestId, for example: ${bad[0].line.slice(0, 120)}`);
      },
    },
    {
      part: "A",
      title: "You named the three hidden failures using only your logs and dashboards",
      hint: "Run npm run attack:day20-hidden-failures, find all three in your logs, then check: npm run attack:day20-hidden-failures -- --reveal",
      manual: "Did you name all three hidden failures before running the --reveal command?",
    },
    {
      part: "B",
      title: "When the database goes offline, /readyz answers 503 within 3 seconds and /healthz still answers 200",
      hint: "/healthz: just 200 (no database). /readyz: run SELECT 1 with a 2-second timeout; on failure or timeout answer 503.",
      async run() {
        buildOnce();
        const databaseUrl = process.env.DATABASE_URL;
        if (!databaseUrl) return fail("DATABASE_URL isn't set.");
        proxy = await startDbProxy(databaseUrl, 5546);
        server = await startNext(3300, { DATABASE_URL: proxy.url, DIRECT_URL: proxy.url });
        const [health, ready] = [await status(`${server.url}/healthz`), await status(`${server.url}/readyz`)];
        if (health !== 200 || ready !== 200) return fail(`Before the outage: /healthz ${health || "no answer"}, /readyz ${ready || "no answer"} (both should be 200).`);
        proxy.goOffline();
        const started = Date.now();
        const readyDuring = await status(`${server.url}/readyz`);
        const seconds = ((Date.now() - started) / 1000).toFixed(1);
        const healthDuring = await status(`${server.url}/healthz`);
        if (readyDuring !== 503) return fail(`During the outage /readyz answered ${readyDuring || "nothing within 3 s"} (after ${seconds} s), not 503.`);
        return healthDuring === 200 ? pass() : fail(`During the outage /healthz answered ${healthDuring || "nothing within 3 s"}; it should stay 200.`);
      },
    },
    {
      part: "B",
      title: "Your uptime alert arrived during the game day",
      hint: "Set up an uptime monitor (for example UptimeRobot or Better Stack, free) on /readyz before the game day.",
      manual: "During npm run attack:day20-db-outage, did your uptime monitor alert you?",
    },
    {
      part: "B",
      title: "Your status page was updated within 10 minutes",
      hint: "Create a free status page and post a plain-words update as soon as the alert arrives.",
      manual: "Did you update your status page within 10 minutes of the outage starting?",
    },
    {
      part: "B",
      title: "POSTMORTEM.md is complete: summary, impact, timeline, root cause, what went well, action items with owners",
      hint: "Copy docs/templates/POSTMORTEM.md to POSTMORTEM.md, fill in every section and give every action item an owner.",
      async run() {
        if (!fs.existsSync("POSTMORTEM.md")) return fail("There's no POSTMORTEM.md in the project folder.");
        const text = fs.readFileSync("POSTMORTEM.md", "utf8");
        const section = (name: string) => text.split(new RegExp(`^##\\s+${name}\\s*$`, "im"))[1]?.split(/^##\s/m)[0]?.trim() ?? "";
        const problems = [];
        for (const name of SECTIONS) {
          const body = section(name);
          if (!body) problems.push(`no "${name}" section`);
          else if (/<[^>\n]+>/.test(body)) problems.push(`"${name}" still has <placeholders>`);
        }
        const actionRows = section("Action items").split("\n").filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l)).slice(1);
        const owned = actionRows.filter((row) => (row.split("|")[2] ?? "").trim());
        if (section("Action items") && !owned.length) problems.push("no action item has an owner");
        return problems.length ? fail(problems.join(", ") + ".") : pass();
      },
    },
  ],
  async cleanup() {
    await server?.stop();
    proxy?.close();
  },
};

export default check;
