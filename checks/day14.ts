// Day 14 · Webhooks and money (Webhooks & payments)
// Check passes when: Forged webhook gets 401, replayed event processed once, test email passes SPF, DKIM and DMARC.
// Browser-only success doesn't mark the order paid, reconciliation fixes a dropped webhook, a double refund
// refunds once.
import dns from "dns/promises";
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, request } from "./lib/http";
import { mockGet } from "./lib/mocks";
import { pendingOrder, sleep } from "./lib/shop";
import { amountOf, capture, orderStatus, sendWebhook, signedWebhook } from "./lib/payments";

const CHECKER_ADDRESS = 3;
const EMAIL_DOMAIN = process.env.EMAIL_DOMAIN;

// Waits up to `seconds` for an order to become paid (webhooks may be processed in a background job).
async function paidWithin(id: number, seconds: number) {
  for (let i = 0; i < seconds; i++) {
    if ((await orderStatus(id)).status === "paid") return true;
    await sleep(1000);
  }
  return false;
}

const check: DayCheck = {
  day: 14,
  title: "Webhooks and money",
  items: [
    {
      part: "A",
      title: "A forged payment webhook (wrong signature) gets 401",
      hint: "Verify x-razorpay-signature (HMAC-SHA256 of the raw body with your webhook secret) before reading the event. Reject with 401.",
      async run() {
        const order = await pendingOrder(await loginAs("checker"), CHECKER_ADDRESS);
        const { body } = signedWebhook("pay_forged000001", order.razorpayOrderId, 100, "not-the-real-secret");
        const res = await sendWebhook(body, "0".repeat(64), `evt_forged_${Date.now()}`);
        await sleep(2000);
        if ((await orderStatus(order.id)).status === "paid") return fail("The forged webhook marked the order as paid.");
        return res.status === 401 ? pass() : fail(`Got status ${res.status}, expected 401.`);
      },
    },
    {
      part: "A",
      title: "The same signed webhook event sent 3 times is processed once (one payment)",
      hint: "Store each x-razorpay-event-id (unique) and skip events you've already seen. Also make \"record payment\" safe to run twice.",
      async run() {
        const order = await pendingOrder(await loginAs("checker"), CHECKER_ADDRESS);
        const paid = await capture(order.razorpayOrderId, false);
        const { body, signature } = signedWebhook(paid.razorpay_payment_id, order.razorpayOrderId, await amountOf(order.razorpayOrderId));
        const eventId = `evt_replay_${Date.now()}`;
        for (let i = 0; i < 3; i++) await sendWebhook(body, signature, eventId);
        if (!(await paidWithin(order.id, 15))) return fail("A correctly signed webhook didn't mark the order paid.");
        await sleep(3000); // give any duplicate jobs time to finish
        const payments = (await orderStatus(order.id)).payments.length;
        return payments === 1 ? pass() : fail(`The order has ${payments} payments after 3 copies of one event.`);
      },
    },
    {
      part: "A",
      title: `Email from ${EMAIL_DOMAIN ?? "your domain"} passes SPF, DKIM and DMARC (DNS records exist)`,
      hint: "Add the SPF (TXT v=spf1 ...), DKIM (TXT <selector>._domainkey) and DMARC (TXT _dmarc, v=DMARC1) records your email provider gives you.",
      ...(EMAIL_DOMAIN
        ? {
            async run() {
              const txt = async (name: string) => (await dns.resolveTxt(name).catch(() => [])).map((r) => r.join(""));
              const selector = process.env.EMAIL_DKIM_SELECTOR || "resend";
              const missing = [];
              if (!(await txt(EMAIL_DOMAIN)).some((r) => r.startsWith("v=spf1"))) missing.push(`SPF (TXT on ${EMAIL_DOMAIN})`);
              if (!(await txt(`${selector}._domainkey.${EMAIL_DOMAIN}`)).some((r) => r.includes("p="))) missing.push(`DKIM (TXT on ${selector}._domainkey.${EMAIL_DOMAIN})`);
              if (!(await txt(`_dmarc.${EMAIL_DOMAIN}`)).some((r) => r.startsWith("v=DMARC1"))) missing.push(`DMARC (TXT on _dmarc.${EMAIL_DOMAIN})`);
              return missing.length ? fail(`Missing: ${missing.join(", ")}.`) : pass();
            },
          }
        : { manual: "No EMAIL_DOMAIN set. Did a test email from your own domain pass SPF, DKIM and DMARC (Gmail: Show original)?" }),
    },
    {
      part: "B",
      title: "A \"payment succeeded\" call from the browser with a bad signature does not mark the order paid",
      hint: "In /api/payments/success, check razorpay_signature = HMAC(order_id|payment_id, key secret) on the server, or ignore the browser and wait for the webhook.",
      async run() {
        const checker = await loginAs("checker");
        const order = await pendingOrder(checker, CHECKER_ADDRESS);
        await request("/api/payments/success", {
          method: "POST",
          body: { orderId: order.id, razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: "pay_fakebrowser01", razorpay_signature: "bad" },
          session: checker,
        });
        return (await orderStatus(order.id)).status === "paid" ? fail("The order is now \"paid\", but no money was taken.") : pass();
      },
    },
    {
      part: "B",
      title: "Reconciliation (POST /api/cron/reconcile) marks an order paid when its webhook was lost",
      hint: "For each pending order with a Razorpay order id, ask Razorpay for its payments (GET /v1/orders/<id>/payments) and record captured ones.",
      async run() {
        const order = await pendingOrder(await loginAs("checker"), CHECKER_ADDRESS);
        await capture(order.razorpayOrderId, false); // paid at Razorpay, webhook lost
        const run = await request("/api/cron/reconcile", { method: "POST", headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
        if (run.status >= 300) return fail(`POST /api/cron/reconcile got status ${run.status}.`);
        return (await paidWithin(order.id, 15)) ? pass() : fail("After reconciliation the order is still not paid.");
      },
    },
    {
      part: "B",
      title: "Refunding the same order twice at once refunds it only once",
      hint: "Make refunds idempotent: claim the refund in the database first (unique per order), and pass Razorpay an idempotency key.",
      async run() {
        const order = await pendingOrder(await loginAs("checker"), CHECKER_ADDRESS);
        const paid = await capture(order.razorpayOrderId, true);
        if (!(await paidWithin(order.id, 15))) return fail("The test order never became paid, so it couldn't be refunded.");
        const admin = await loginAs("admin");
        await Promise.all([1, 2].map(() => request("/api/admin/refunds", { method: "POST", body: { orderId: order.id }, session: admin })));
        await sleep(2000);
        const { refunds } = await mockGet("/razorpay");
        const count = refunds.filter((r: any) => r.payment_id === paid.razorpay_payment_id).length;
        return count === 1 ? pass() : fail(`Razorpay shows ${count} refunds for one payment.`);
      },
    },
  ],
};

export default check;
