// Day 12 · Break it: one partner key sends 150 requests at once. Does a normal shopper still get served?
// Usage: npm run attack:day12-partner-flood
import { start } from "./lib";
import { request } from "../checks/lib/http";

const FLOOD_KEY = "vk_partner_9b4e2d7c1a8f6035"; // "Load Test Partner" in prisma/seed.ts

async function main() {
  start("Day 12 · Partner flood");
  // Use /api/v1/products once you have it; until then, the old partner route.
  const path = (await request("/api/v1/products", { headers: { "x-api-key": FLOOD_KEY } })).status === 404 ? "/api/partner/products" : "/api/v1/products";
  console.log(`Flooding ${path} with 150 requests...`);
  const started = performance.now();
  const replies = await Promise.all(
    Array.from({ length: 150 }, (_, i) => request(`${path}?page=${(i % 20) + 1}`, { headers: { "x-api-key": FLOOD_KEY }, timeoutMs: 60000 }).catch(() => null)),
  );
  const counts: Record<string, number> = {};
  for (const r of replies) counts[r ? String(r.status) : "no answer"] = (counts[r ? String(r.status) : "no answer"] ?? 0) + 1;
  console.log(`Done in ${Math.round(performance.now() - started)} ms. Statuses:`, counts);
  const limited = replies.find((r) => r?.status === 429);
  console.log(limited ? `Retry-After: ${limited.headers.get("retry-after") ?? "(missing!)"}` : "No 429 at all: nothing stops this key.");

  const shopper = performance.now();
  const normal = await request("/api/products?page=1");
  console.log(`A normal shopper right after: ${normal.status} in ${Math.round(performance.now() - shopper)} ms`);
  process.exit(0);
}

main();
