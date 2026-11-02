import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Called by the browser after Razorpay checkout says the payment worked.
export async function POST(req: Request) {
  const { orderId, razorpay_payment_id } = await req.json();
  const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  await prisma.payment.create({
    data: { orderId: order.id, razorpayPaymentId: String(razorpay_payment_id), amount: order.total, status: "captured" },
  });
  await prisma.order.update({ where: { id: order.id }, data: { status: "paid" } });
  return NextResponse.json({ ok: true, status: "paid" });
}
