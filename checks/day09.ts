// Day 9 · Fast queries (Indexing & query performance)
// Check passes when: p95 under target on 50,000 rows, queries per request under the limit, page size capped,
// 300 requests with no connection errors.
import { fail, pass, type DayCheck } from "./lib/runner";
import { request } from "./lib/http";
import { sql } from "./lib/db";
import { allAtOnce, sleep } from "./lib/shop";

const P95_TARGET_MS = 800;
const MAX_QUERIES = 5;

const productsOf = (json: any) => json?.products ?? json?.items ?? json?.data;

async function timed(path: string) {
  const started = performance.now();
  const reply = await request(path, { timeoutMs: 30000 });
  return { ms: performance.now() - started, status: reply.status };
}

// Transactions committed in this database so far (each plain query counts as one).
async function committed() {
  await sql("SELECT pg_stat_clear_snapshot()");
  const [row] = await sql("SELECT xact_commit::bigint AS n FROM pg_stat_database WHERE datname = current_database()");
  return Number(row.n);
}

const check: DayCheck = {
  day: 9,
  title: "Fast queries",
  note: "This day sends about 450 requests and waits for database statistics. It takes about a minute.",
  items: [
    {
      title: `Product list p95 under ${P95_TARGET_MS} ms (100 requests, 10 at a time, pages across 50,000 products)`,
      hint: "Fix the N+1 seller lookup with one join or batched query, add the indexes EXPLAIN asks for, and use one shared database client.",
      async run() {
        for (let i = 0; i < 3; i++) await timed("/api/products?page=1"); // warm up
        const pages = Array.from({ length: 100 }, (_, i) => ((i * 37) % 2000) + 1);
        const times: number[] = [];
        let errors = 0;
        for (let i = 0; i < pages.length; i += 10) {
          const batch = await Promise.all(pages.slice(i, i + 10).map((p) => timed(`/api/products?page=${p}`).catch(() => null)));
          for (const r of batch) {
            if (!r || r.status !== 200) errors++;
            else times.push(r.ms);
          }
        }
        if (errors) return fail(`${errors} of 100 requests failed.`);
        times.sort((a, b) => a - b);
        const p95 = Math.round(times[94]);
        return p95 < P95_TARGET_MS ? pass() : fail(`p95 is ${p95} ms (median ${Math.round(times[49])} ms).`);
      },
    },
    {
      title: `One product-list request runs ${MAX_QUERIES} database queries or fewer`,
      hint: "Replace the loop that looks up each product's seller with one include/join, or one findMany with { id: { in: ids } }.",
      async run() {
        await request("/api/products?page=3");
        await sleep(11000); // Postgres publishes its counters within about 10 seconds
        const before = await committed();
        for (let i = 0; i < 10; i++) await request("/api/products?page=3");
        await sleep(11000);
        const perRequest = Math.max(0, (await committed()) - before - 2) / 10;
        return perRequest <= MAX_QUERIES ? pass() : fail(`About ${Math.round(perRequest)} queries per request.`);
      },
    },
    {
      title: "Asking for 1,000 products at once returns 50 or fewer",
      hint: "Cap the page size on the server, e.g. take: Math.min(limit, 50), whatever the client asks for.",
      async run() {
        const reply = await request("/api/products?limit=1000", { timeoutMs: 30000 }).catch(() => null);
        if (!reply) return fail("The request took over 30 seconds.");
        const products = productsOf(reply.json);
        if (!Array.isArray(products)) return fail(`Got status ${reply.status} and no product list.`);
        return products.length <= 50 ? pass() : fail(`It returned ${products.length} products.`);
      },
    },
    {
      title: "300 requests at the same moment all succeed (no \"too many connections\")",
      hint: "Use one shared PrismaClient (src/lib/db.ts) with the pooled connection string. Never create a client inside a request.",
      async run() {
        const replies = await allAtOnce(300, (i) => request(`/api/products?page=${(i % 50) + 1}`, { timeoutMs: 90000 }));
        const failed = replies.filter((r) => r instanceof Error || r.status >= 500);
        if (!failed.length) return pass();
        const tooMany = failed.some((r) => !(r instanceof Error) && /too many|connection slots/i.test(r.text));
        await sleep(12000); // let leftover connections close before the next check
        return fail(`${failed.length} of 300 requests failed${tooMany ? " with \"too many connections\"" : ""}.`);
      },
    },
  ],
};

export default check;
