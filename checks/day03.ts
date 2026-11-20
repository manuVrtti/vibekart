// Day 3 · Debug like an engineer (Debugging)
// Check passes when: Order totals correct, bad input returns an error instead of success,
// SPEC.md has goal, constraints and acceptance tests.
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, request, type Session } from "./lib/http";
import { headings, readRepoFile } from "./lib/files";

// The checker's cart: 2 x BassBuds (₹1,499) + 1 x Chai Master Kettle (₹899) = ₹3,897.
const SUBTOTAL = 3897;
const CASES = [
  { coupon: undefined, expected: 3897 },
  { coupon: "WELCOME10", expected: 3507.3 },
  { coupon: "FLAT100", expected: 3797 },
];
const CHECKER_ADDRESS_ID = 3;

// Works with totals in rupees ("total") and, after Day 14, in paise ("totalPaise").
function totalInRupees(order: any): number | null {
  if (typeof order?.total === "number") return order.total;
  if (typeof order?.totalPaise === "number") return order.totalPaise / 100;
  return null;
}

async function fillCart(session: Session) {
  const cart = await request("/api/cart", { session });
  for (const item of cart.json?.items ?? []) {
    await request(`/api/cart/${item.productId ?? item.product?.id}`, { method: "DELETE", session });
  }
  await request("/api/cart", { method: "POST", body: { productId: 4, qty: 2 }, session });
  await request("/api/cart", { method: "POST", body: { productId: 5, qty: 1 }, session });
}

const check: DayCheck = {
  day: 3,
  title: "Debug like an engineer",
  items: [
    {
      title: `Order totals are correct with no coupon, WELCOME10 and FLAT100 (cart ₹${SUBTOTAL})`,
      hint: "Place an order with WELCOME10 and compare the total with what you expect. Look for a database call in src/lib/checkout.ts that is never awaited.",
      async run() {
        const session = await loginAs("checker");
        for (const { coupon, expected } of CASES) {
          await fillCart(session);
          const placed = await request("/api/orders", {
            method: "POST",
            body: { addressId: CHECKER_ADDRESS_ID, couponCode: coupon },
            session,
            headers: { "idempotency-key": `day3-${coupon}-${Date.now()}` },
          });
          if (placed.status >= 400) return fail(`Placing an order${coupon ? ` with ${coupon}` : ""} failed with status ${placed.status}.`);
          const saved = await request(`/api/orders/${placed.json.id}`, { session });
          const total = totalInRupees(saved.json);
          if (total === null || Math.abs(total - expected) > 0.01) {
            return fail(`With ${coupon ?? "no coupon"} the saved total is ${total}, expected ${expected}.`);
          }
        }
        return pass();
      },
    },
    {
      title: "Bad input gets an error (400), not a crash or success: orders and addresses",
      hint: "Run the attack script and read the stack trace in the npm run dev terminal. One handler crashes inside its catch block; another catches every error and still says ok: true.",
      async run() {
        const session = await loginAs("checker");
        const order = await request("/api/orders", { method: "POST", body: { addressId: "abc" }, session });
        if (order.status !== 400 && order.status !== 422) return fail(`POST /api/orders with a bad addressId got status ${order.status}.`);
        const address = await request("/api/addresses", { method: "POST", body: { pincode: "12" }, session });
        if (address.json?.ok === true || (address.status !== 400 && address.status !== 422)) {
          return fail(`POST /api/addresses with a bad pincode got status ${address.status} and ${address.text.slice(0, 60)}.`);
        }
        return pass();
      },
    },
    {
      title: "SPEC.md has a goal, constraints and acceptance tests",
      hint: "Copy docs/templates/SPEC.md to SPEC.md in the project folder and fill it in for your next feature.",
      async run() {
        const spec = readRepoFile("SPEC.md");
        if (!spec) return fail("There is no SPEC.md in the project folder.");
        if (spec === readRepoFile("docs/templates/SPEC.md")) return fail("SPEC.md is still the empty template.");
        const h = headings(spec);
        const missing = ["goal", "constraint", "acceptance"].filter((word) => !h.some((line) => line.includes(word)));
        return missing.length ? fail(`Missing section(s): ${missing.join(", ")}.`) : pass();
      },
    },
  ],
};

export default check;
