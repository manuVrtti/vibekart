// Day 12 · APIs other people can use (REST API design & rate limiting)
// Check passes when: Errors match the format with no stack traces, v1 keeps its old shape, partner flood gets 429
// while normal users are fine.
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, request, type Reply } from "./lib/http";

const PARTNER_KEY = "vk_partner_3f9a1c7e5b2d4a60"; // "ShopNow Partner App" (prisma/seed.ts)
const FLOOD_KEY = "vk_partner_9b4e2d7c1a8f6035"; // "Load Test Partner": only the flood uses it
// The v1 product shape partners already rely on (what /api/partner/products returned on day one).
export const V1_PRODUCT_KEYS = ["category", "createdAt", "description", "id", "imageUrl", "mrp", "name", "price", "sellerId", "stock", "updatedAt"];

const productsOf = (json: any) => json?.products ?? json?.items ?? json?.data;

function errorProblem(label: string, reply: Reply) {
  if (/\n\s+at |"stack"/.test(reply.text)) return `${label}: the answer contains a stack trace.`;
  if (reply.status < 400 || reply.status >= 500) return `${label}: got status ${reply.status}, expected a 4xx.`;
  const e = reply.json?.error;
  if (!e || typeof e !== "object") return `${label}: "error" is not an object { code, message, requestId }.`;
  const missing = ["code", "message", "requestId"].filter((k) => typeof e[k] !== "string" || !e[k]);
  return missing.length ? `${label}: error is missing ${missing.join(", ")}.` : null;
}

const check: DayCheck = {
  day: 12,
  title: "APIs other people can use",
  items: [
    {
      title: "Bad input to 4 endpoints returns { error: { code, message, requestId } } with a 4xx and no stack trace",
      hint: "Use one error helper everywhere: validate input, return 400/404 with { error: { code, message, requestId } }, and log the stack on the server only.",
      async run() {
        const checker = await loginAs("checker");
        const b = await loginAs("userB");
        const attempts: [string, Promise<Reply>][] = [
          ["POST /api/products/abc/reviews", request("/api/products/abc/reviews", { method: "POST", body: { rating: "five", body: 5 }, session: b })],
          ["GET /api/orders/abc", request("/api/orders/abc", { session: checker })],
          ["POST /api/cart", request("/api/cart", { method: "POST", body: { productId: "abc", qty: 0 }, session: checker })],
          ["POST /api/addresses", request("/api/addresses", { method: "POST", body: { pincode: "abc" }, session: checker })],
        ];
        for (const [label, promise] of attempts) {
          const problem = errorProblem(label, await promise);
          if (problem) return fail(problem);
        }
        return pass();
      },
    },
    {
      title: "GET /api/v1/products (partner key) returns products in the documented v1 shape",
      hint: "Build the v1 response field by field (a mapper), never by passing database rows through. Renaming a column must not change v1.",
      async run() {
        const reply = await request("/api/v1/products", { headers: { "x-api-key": PARTNER_KEY } });
        const products = productsOf(reply.json);
        if (reply.status !== 200 || !Array.isArray(products) || !products.length) return fail(`/api/v1/products got status ${reply.status} and no products.`);
        const keys = Object.keys(products[0]).sort();
        const extra = keys.filter((k) => !V1_PRODUCT_KEYS.includes(k));
        const missing = V1_PRODUCT_KEYS.filter((k) => !keys.includes(k));
        if (!extra.length && !missing.length) return pass();
        return fail(`v1 shape changed. ${missing.length ? `Missing: ${missing.join(", ")}. ` : ""}${extra.length ? `Extra: ${extra.join(", ")}.` : ""}`);
      },
    },
    {
      title: "A flood from one partner key gets 429 with Retry-After, while normal shoppers still get 200",
      hint: "Count requests per API key per minute (in the database or Redis); over the limit, answer 429 with a Retry-After header. Limit the key, not everyone.",
      async run() {
        const flood = Promise.all(
          Array.from({ length: 150 }, () => request("/api/v1/products", { headers: { "x-api-key": FLOOD_KEY }, timeoutMs: 60000 }).catch(() => null)),
        );
        const shoppers = Promise.all(Array.from({ length: 5 }, (_, i) => request(`/api/products?page=${i + 1}`, { timeoutMs: 60000 }).catch(() => null)));
        const [floodReplies, shopperReplies] = await Promise.all([flood, shoppers]);
        const limited = floodReplies.filter((r) => r?.status === 429);
        if (!limited.length) return fail("150 requests from one key at once: none got 429.");
        if (!limited.every((r) => r!.headers.get("retry-after"))) return fail("The 429 answers have no Retry-After header.");
        const hurt = shopperReplies.filter((r) => r?.status !== 200).length;
        return hurt ? fail(`${hurt} of 5 normal shoppers did not get 200 during the flood.`) : pass();
      },
    },
  ],
};

export default check;
