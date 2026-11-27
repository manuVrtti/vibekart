// Helpers for Day 14: pretend to be Razorpay.
import crypto from "crypto";
import { mockGet, mockPost } from "./mocks";
import { loginAs, request } from "./http";
import { BASE_URL } from "./target";

// Captures a payment at the fake Razorpay. With webhook: false, VibeKart is never told (a "dropped" webhook).
export async function capture(razorpayOrderId: string, webhook: boolean) {
  const result = await mockPost("/razorpay/capture", { order_id: razorpayOrderId, webhook });
  if (!result?.razorpay_payment_id) throw new Error("The fake Razorpay doesn't know this order.");
  return result as { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
}

// The amount (in paise) the fake Razorpay holds for an order.
export async function amountOf(razorpayOrderId: string) {
  const { orders } = await mockGet("/razorpay");
  return (orders.find((o: any) => o.id === razorpayOrderId)?.amount ?? 100) as number;
}

// A payment.captured webhook, shaped like Razorpay's and signed with `secret` (default: the real one from .env).
export function signedWebhook(paymentId: string, razorpayOrderId: string, amountPaise: number, secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "") {
  const body = JSON.stringify({
    event: "payment.captured",
    created_at: Math.floor(Date.now() / 1000),
    payload: { payment: { entity: { id: paymentId, order_id: razorpayOrderId, amount: amountPaise, status: "captured", email: "customer@vibekart.test" } } },
  });
  const signature = crypto.createHmac("sha256", secret).update(body).digest("hex");
  return { body, signature };
}

// Sends a webhook the way Razorpay does: the exact raw body, the signature and an event id.
export function sendWebhook(body: string, signature: string, eventId: string) {
  return fetch(`${BASE_URL}/api/payments/webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-razorpay-signature": signature, "x-razorpay-event-id": eventId },
    body,
  });
}

// An order's status and payments, as its owner (the checker) sees them.
export async function orderStatus(id: number) {
  const checker = await loginAs("checker");
  const reply = await request(`/api/orders/${id}`, { session: checker });
  return { status: reply.json?.status as string | undefined, payments: (reply.json?.payments ?? []) as unknown[] };
}
