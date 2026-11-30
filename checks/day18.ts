// Day 18 · Fast server, ready for a spike (Caching & horizontal scaling)
// Check passes when: Price changes show within seconds, memory stays flat over a 10-minute run, p95 under target,
// load-test result saved in the repo. Sessions survive across instances, an order in progress completes after
// SIGTERM, a 20× spike test keeps errors under 1%.
// Part B starts two production copies of the app behind a load balancer (ports 3200-3202).
import fs from "fs";
import { fail, pass, type DayCheck } from "./lib/runner";
import { ACCOUNTS, login, loginAs, request, type Session } from "./lib/http";
import { sql } from "./lib/db";
import { git } from "./lib/files";
import { mockPost } from "./lib/mocks";
import { addToCart, emptyCart, placeOrder, sleep } from "./lib/shop";
import { startTwoServers } from "./lib/servers";

const PRODUCT = 13; // sold by seller@vibekart.test
const P95_TARGET_MS = 1000;
const MAX_HEAP_GROWTH = 20; // percent
const MIN_MINUTES = 10;

type LoadResult = { route: string; users: number; minutes: number; requestsPerUserPerSecond?: number | string; requests: number; errorRatePercent: number; p95Ms: number; heapGrowthPercent: number | null };

// The newest saved npm run load result, and whether it is committed.
function latestLoadResult() {
  if (!fs.existsSync("load-results")) return null;
  const files = fs.readdirSync("load-results").filter((f) => f.endsWith(".json")).sort();
  const file = files.at(-1);
  if (!file) return null;
  return { file: `load-results/${file}`, data: JSON.parse(fs.readFileSync(`load-results/${file}`, "utf8")) as LoadResult };
}

let cluster: Awaited<ReturnType<typeof startTwoServers>> | null = null;
async function twoServers() {
  return (cluster ??= await startTwoServers());
}

const check: DayCheck = {
  day: 18,
  title: "Fast server, ready for a spike",
  note: "Part B builds the app and starts two copies of it behind a load balancer. This day takes about 2 minutes.",
  items: [
    {
      part: "A",
      title: "After a seller changes a price, the product API shows the new price within 5 seconds",
      hint: "Cache product reads with a TTL (about 5 minutes), and delete the cached product whenever it is updated.",
      async run() {
        const seller = await loginAs("seller");
        const [{ price }] = await sql("SELECT price FROM products WHERE id = $1", [PRODUCT]);
        await request(`/api/products/${PRODUCT}`); // make sure it's cached
        const newPrice = Number(price) + 7;
        try {
          const update = await request(`/api/seller/products/${PRODUCT}`, { method: "PATCH", body: { price: newPrice }, session: seller });
          if (update.status >= 300) return fail(`The seller's price update got status ${update.status}.`);
          for (let i = 0; i < 10; i++) {
            const shown = await request(`/api/products/${PRODUCT}`);
            if (Number((shown.json?.product ?? shown.json)?.price) === newPrice) return pass();
            await sleep(500);
          }
          return fail(`5 seconds later, /api/products/${PRODUCT} still shows the old price.`);
        } finally {
          await request(`/api/seller/products/${PRODUCT}`, { method: "PATCH", body: { price: Number(price) }, session: seller });
        }
      },
    },
    {
      part: "A",
      title: `Memory stays flat during a ${MIN_MINUTES}-minute load test (heap grows ${MAX_HEAP_GROWTH}% or less)`,
      hint: `Run npm run load (200 users, ${MIN_MINUTES} minutes). If the heap keeps growing, look for global arrays and maps that only grow.`,
      async run() {
        const latest = latestLoadResult();
        if (!latest) return fail("No load test result yet. Run npm run load.");
        const r = latest.data;
        if (r.minutes < MIN_MINUTES) return fail(`${latest.file} ran for ${r.minutes} minute(s); run it for ${MIN_MINUTES}.`);
        if (r.heapGrowthPercent === null) return fail(`${latest.file} has no memory numbers.`);
        return r.heapGrowthPercent <= MAX_HEAP_GROWTH ? pass() : fail(`The heap grew ${r.heapGrowthPercent}% during the run (${latest.file}).`);
      },
    },
    {
      part: "A",
      title: `In that load test (200 users, a request a second each), p95 is under ${P95_TARGET_MS} ms with under 1% errors`,
      hint: "Profile the route under load: cache what rarely changes, and avoid one query per item.",
      async run() {
        const latest = latestLoadResult();
        if (!latest) return fail("No load test result yet. Run npm run load.");
        const r = latest.data;
        if (r.users < 200) return fail(`${latest.file} used ${r.users} users; the target is for 200.`);
        const rate = r.requestsPerUserPerSecond;
        if (typeof rate === "number" && rate < 1) return fail(`${latest.file} sent ${rate} request(s) a second per user; run it at 1 or more.`);
        if (r.errorRatePercent >= 1) return fail(`${r.errorRatePercent}% of requests failed.`);
        return r.p95Ms < P95_TARGET_MS ? pass() : fail(`p95 was ${r.p95Ms} ms.`);
      },
    },
    {
      part: "A",
      title: "The load test result is committed in the repo (load-results/)",
      hint: "git add load-results/ and commit it, so your mentor (and this check) can see it.",
      async run() {
        const latest = latestLoadResult();
        if (!latest) return fail("No load test result yet. Run npm run load.");
        const tracked = git("ls-files load-results").trim().split("\n").filter(Boolean);
        return tracked.includes(latest.file) ? pass() : fail(`${latest.file} isn't committed.`);
      },
    },
    {
      part: "B",
      title: "A login made on one copy of the app works on the other copy",
      hint: "Keep sessions in the database or Redis, never in a Map in server memory.",
      async run() {
        const { url } = await twoServers();
        const session = await login(ACCOUNTS.checker.email, ACCOUNTS.checker.password, url);
        const statuses = [];
        for (let i = 0; i < 6; i++) statuses.push((await request("/api/auth/me", { session, base: url })).status);
        const bad = statuses.filter((s) => s !== 200).length;
        return bad === 0 ? pass() : fail(`${bad} of 6 requests (spread over both copies) were not logged in: ${statuses.join(", ")}.`);
      },
    },
    {
      part: "B",
      title: "A 20× spike (10 → 200 logged-in shoppers for 30 seconds) has under 1% errors",
      hint: "Both copies must share sessions and limits (database or Redis), and every request must be quick (no per-request connection pools).",
      async run() {
        const { url } = await twoServers();
        const session: Session = await login(ACCOUNTS.checker.email, ACCOUNTS.checker.password, url);
        let total = 0;
        let errors = 0;
        const shopper = async (until: number) => {
          while (Date.now() < until) {
            const status = await request("/api/cart", { session, base: url, timeoutMs: 10000 }).then((r) => r.status, () => 0);
            total++;
            if (status === 0 || status >= 400) errors++;
          }
        };
        const start = Date.now();
        await Promise.all([
          ...Array.from({ length: 10 }, () => shopper(start + 30000)),
          ...Array.from({ length: 190 }, async () => (await sleep(10000), shopper(start + 30000))),
        ]);
        const rate = Math.round((errors / Math.max(1, total)) * 1000) / 10;
        return rate < 1 ? pass() : fail(`${errors} of ${total} requests failed (${rate}%).`);
      },
    },
    {
      part: "B",
      title: "An order in progress still completes when its server gets SIGTERM",
      hint: "On SIGTERM, stop taking new requests and let running ones finish (up to 25 seconds) before exiting. Never call process.exit straight away.",
      async run() {
        const { servers } = await twoServers();
        const copy = servers[0];
        const buyer = await login(ACCOUNTS.checker.email, ACCOUNTS.checker.password, copy.url);
        await emptyCart(buyer, copy.url);
        await addToCart(buyer, 5, 1, copy.url);
        await mockPost("/razorpay/mode", { slowOrdersMs: 6000 }); // a slow payment provider keeps the order "in flight"
        try {
          const started = Date.now();
          const order = placeOrder(buyer, 3, undefined, 40000, copy.url).catch(() => null);
          await sleep(2000);
          copy.sigterm();
          const placed = await order;
          if (!placed || placed.status >= 300) return fail(`The order died with the server (status ${placed?.status ?? "none"} after ${Math.round((Date.now() - started) / 1000)} s).`);
          const [row] = await sql("SELECT id FROM orders WHERE id = $1", [placed.json?.id ?? 0]);
          return row ? pass() : fail("The order answered, but it isn't in the database.");
        } finally {
          await mockPost("/razorpay/mode", { slowOrdersMs: 0 });
          await emptyCart(await loginAs("checker"));
        }
      },
    },
  ],
  async cleanup() {
    await cluster?.stop();
  },
};

export default check;
