// Day 13 · Work in the background (Queues & cron jobs)
// Check passes when: Orders respond in under 1 second with email down, email arrives after it recovers,
// failing job lands in the dead letter queue.
import { fail, pass, type DayCheck } from "./lib/runner";
import { ACCOUNTS, login, loginAs, request } from "./lib/http";
import { mockGet, mockPost } from "./lib/mocks";
import { addToCart, emptyCart, placeOrder, sleep } from "./lib/shop";

const stamp = Date.now();
let orderWhileDown: number | null = null;

// Polls fn every 3 seconds for up to `seconds`; returns true as soon as fn does.
async function within(seconds: number, fn: () => Promise<boolean>) {
  for (let waited = 0; waited <= seconds; waited += 3) {
    if (await fn()) return true;
    await sleep(3000);
  }
  return false;
}

const check: DayCheck = {
  day: 13,
  title: "Work in the background",
  note: "This day waits for background jobs: up to 3 minutes.",
  items: [
    {
      title: "With the email service down, placing an order answers in under 1 second",
      hint: "Don't send email (or make invoices) inside the request. Put a job in a queue table and let a worker send it later.",
      async run() {
        const checker = await loginAs("checker");
        await request("/api/orders", { method: "POST", body: {}, session: checker }); // warm up (compiles the route)
        await emptyCart(checker);
        await addToCart(checker, 5);
        await mockPost("/email/mode", { mode: "off" });
        try {
          const started = performance.now();
          const placed = await placeOrder(checker, 3, undefined, 30000).catch(() => null);
          const ms = Math.round(performance.now() - started);
          if (!placed || placed.status >= 300) return fail(`The order failed (status ${placed?.status ?? "none"}) after ${ms} ms.`);
          orderWhileDown = placed.json?.id ?? null;
          return ms < 1000 ? pass() : fail(`The order took ${ms} ms.`);
        } finally {
          await mockPost("/email/mode", { mode: "on" });
          await emptyCart(checker);
        }
      },
    },
    {
      title: "When email comes back, that order's confirmation email arrives within 90 seconds",
      hint: "Retry failed jobs with exponential backoff (start at 2 seconds or less) and jitter, up to 5 times.",
      async run() {
        if (!orderWhileDown) return fail("No order was placed in the previous step.");
        const arrived = await within(90, async () => {
          const inbox = await mockGet(`/email?to=${encodeURIComponent(ACCOUNTS.checker.email)}`);
          return (inbox.messages ?? []).some((m: any) => String(m.subject).includes(`#${orderWhileDown}`));
        });
        return arrived ? pass() : fail(`No email about order #${orderWhileDown} after 90 seconds.`);
      },
    },
    {
      title: "A job that always fails ends up in the dead letter queue (GET /api/admin/dead-letters) within 90 seconds",
      hint: "After the last retry, move the job to a dead-letter table, alert someone, and list those jobs at /api/admin/dead-letters (admin only).",
      async run() {
        const email = `always-fail@d${stamp}.test`;
        await request("/api/auth/signup", {
          method: "POST",
          body: { email, name: "Failing Inbox", password: "AlwaysFail@123", turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" },
          headers: { "cf-turnstile-response": "XXXX.DUMMY.TOKEN.XXXX" },
        });
        const user = await login(email, "AlwaysFail@123");
        const address = await request("/api/addresses", {
          method: "POST",
          body: { name: "Failing Inbox", line1: "1 Bounce Road", city: "Pune", state: "Maharashtra", pincode: "411001", phone: "9800000013" },
          session: user,
        });
        await addToCart(user, 5);
        const placed = await placeOrder(user, address.json?.address?.id ?? address.json?.id, undefined, 30000).catch(() => null);
        if (!placed || placed.status >= 300) return fail(`Placing the order failed (status ${placed?.status ?? "none"}).`);
        const admin = await loginAs("admin");
        let status = 0;
        const found = await within(90, async () => {
          const reply = await request("/api/admin/dead-letters", { session: admin });
          status = reply.status;
          return reply.status === 200 && (reply.text.includes(email) || new RegExp(`"order_?[iI]d"\\s*:\\s*${placed.json.id}\\b`).test(reply.text));
        });
        if (found) return pass();
        return fail(status === 200 ? "The failing email job never showed up in /api/admin/dead-letters." : `/api/admin/dead-letters got status ${status}.`);
      },
    },
  ],
};

export default check;
