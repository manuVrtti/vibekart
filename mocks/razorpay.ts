// Fake Razorpay. Same URLs and shapes as the real API (orders, payments, refunds, webhooks),
// plus a "pay now" button for the browser so you never need a real card.
import crypto from "crypto";
import { state } from "./state";
import { send, sleep, type Req, type Res } from "./http";

const r = state.razorpay;
const randomId = (prefix: string) => `${prefix}_${crypto.randomBytes(7).toString("hex")}`;

function secretFrom(req: Req) {
  const header = req.headers.authorization ?? "";
  const decoded = Buffer.from(header.replace("Basic ", ""), "base64").toString();
  return decoded.split(":")[1] ?? "";
}

// Marks an order as paid in Razorpay, and (unless switched off) sends the webhook to VibeKart.
export async function capturePayment(orderId: string, sendWebhook: boolean) {
  const order = r.orders.get(orderId);
  if (!order) return null;
  const payment = { id: randomId("pay"), order_id: orderId, amount: order.amount, status: "captured", email: "customer@vibekart.test" };
  r.payments.set(payment.id, payment);
  order.status = "paid";

  if (sendWebhook && !r.dropWebhooks) {
    const body = JSON.stringify({ event: "payment.captured", created_at: Math.floor(Date.now() / 1000), payload: { payment: { entity: payment } } });
    const signature = crypto.createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET ?? "").update(body).digest("hex");
    const url = process.env.RAZORPAY_WEBHOOK_URL || "http://localhost:3000/api/payments/webhook";
    fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-razorpay-signature": signature, "x-razorpay-event-id": randomId("evt") },
      body,
    }).catch(() => console.log("[razorpay] webhook could not reach", url));
  }

  const signature = crypto.createHmac("sha256", order.secret).update(`${orderId}|${payment.id}`).digest("hex");
  return { razorpay_payment_id: payment.id, razorpay_order_id: orderId, razorpay_signature: signature };
}

export async function handleRazorpay(req: Req, res: Res, path: string) {
  if (!path.startsWith("/razorpay/")) return false;
  const p = path.slice("/razorpay".length);

  if (req.method === "POST" && p === "/v1/orders") {
    if (r.slowOrdersMs) await sleep(r.slowOrdersMs);
    if (r.failOrders) {
      send(res, 500, { error: { description: "Payment gateway error" } });
      return true;
    }
    const { amount, receipt } = req.json();
    const order = { id: randomId("order"), amount, receipt, secret: secretFrom(req), status: "created" };
    r.orders.set(order.id, order);
    send(res, 200, { id: order.id, amount, currency: "INR", receipt, status: "created" });
    return true;
  }

  let m = p.match(/^\/v1\/orders\/([\w]+)\/payments$/);
  if (req.method === "GET" && m) {
    send(res, 200, { items: [...r.payments.values()].filter((pay) => pay.order_id === m![1]) });
    return true;
  }

  m = p.match(/^\/v1\/payments\/([\w]+)$/);
  if (req.method === "GET" && m) {
    const payment = r.payments.get(m[1]);
    if (payment) send(res, 200, payment);
    else send(res, 404, { error: { description: "Payment not found" } });
    return true;
  }

  m = p.match(/^\/v1\/payments\/([\w]+)\/refund$/);
  if (req.method === "POST" && m) {
    if (r.failRefunds) {
      send(res, 502, { error: { description: "Refund could not be processed" } });
      return true;
    }
    const refund = { id: randomId("rfnd"), payment_id: m[1], amount: req.json().amount, at: new Date().toISOString() };
    r.refunds.push(refund);
    send(res, 200, { id: refund.id, payment_id: refund.payment_id, amount: refund.amount, status: "processed" });
    return true;
  }

  // The browser's "Pay" button in mock mode.
  if (req.method === "POST" && p === "/checkout/pay") {
    const result = await capturePayment(req.json().order_id, true);
    if (result) send(res, 200, result);
    else send(res, 404, { error: "Unknown order" });
    return true;
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" });
    res.end();
    return true;
  }
  return false;
}
