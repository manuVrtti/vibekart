// Razorpay helpers. RAZORPAY_API_BASE points at the fake Razorpay (mocks) or the real test API.
import { toPaise } from "razorpay-payment-verify-utils";

const BASE = process.env.RAZORPAY_API_BASE || "https://api.razorpay.com";

function authHeader() {
  const raw = `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`;
  return "Basic " + Buffer.from(raw).toString("base64");
}

async function razorpay(path: string, method = "GET", body?: unknown) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "content-type": "application/json", authorization: authHeader() },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.description || `Razorpay error ${res.status}`);
  return data;
}

// Amount is in rupees here; Razorpay wants paise.
export function createRazorpayOrder(amountRupees: number, receipt: string) {
  return razorpay("/v1/orders", "POST", {
    amount: toPaise(amountRupees),
    currency: "INR",
    receipt,
  });
}

export function fetchPayment(paymentId: string) {
  return razorpay(`/v1/payments/${paymentId}`);
}

export function refundPayment(paymentId: string, amountRupees: number) {
  return razorpay(`/v1/payments/${paymentId}/refund`, "POST", {
    amount: Math.round(amountRupees * 100),
  });
}
