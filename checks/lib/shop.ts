// Shopping as a check: empty the cart, add an item, place an order.
import crypto from "crypto";
import { request, type Session } from "./http";

export async function emptyCart(session: Session) {
  const cart = await request("/api/cart", { session });
  for (const item of cart.json?.items ?? []) await request(`/api/cart/${item.productId}`, { method: "DELETE", session });
}

export async function addToCart(session: Session, productId: number, qty = 1) {
  const reply = await request("/api/cart", { method: "POST", body: { productId, qty }, session });
  if (reply.status >= 400) throw new Error(`Adding product ${productId} to the cart failed with status ${reply.status}.`);
}

// Places an order from the cart. Every call gets its own Idempotency-Key unless you pass one.
export function placeOrder(session: Session, addressId: number, key: string = crypto.randomUUID(), timeoutMs?: number) {
  return request("/api/orders", {
    method: "POST",
    body: { addressId },
    session,
    headers: { "idempotency-key": key },
    timeoutMs,
  });
}

// Runs fn(0..count-1) all at once and waits for every result (errors are returned, not thrown).
export async function allAtOnce<T>(count: number, fn: (i: number) => Promise<T>) {
  return Promise.all(Array.from({ length: count }, (_, i) => fn(i).catch((err: unknown) => err as Error)));
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Places a pending order for one product and returns its ids (the Razorpay order id too).
export async function pendingOrder(session: Session, addressId: number, productId = 5) {
  await emptyCart(session);
  await addToCart(session, productId);
  const placed = await placeOrder(session, addressId);
  await emptyCart(session);
  const id = placed.json?.id;
  const razorpayOrderId = placed.json?.razorpayOrderId ?? placed.json?.razorpay_order_id;
  if (!id || !razorpayOrderId) throw new Error(`Placing a test order failed with status ${placed.status}.`);
  return { id: id as number, razorpayOrderId: razorpayOrderId as string };
}
