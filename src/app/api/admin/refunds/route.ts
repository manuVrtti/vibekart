import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { refundPayment } from "@/lib/payments";

// Refunds a paid order in full: { orderId }
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { orderId } = await req.json();
  const order = await prisma.order.findUnique({ where: { id: Number(orderId) }, include: { payments: true } });
  const payment = order?.payments[0];
  if (!order || !payment) return NextResponse.json({ error: "No payment for this order" }, { status: 404 });

  const refund = await refundPayment(payment.razorpayPaymentId, order.total);
  await prisma.refund.create({ data: { orderId: order.id, amount: order.total, razorpayRefundId: refund.id } });
  await prisma.order.update({ where: { id: order.id }, data: { status: "refunded" } });
  return NextResponse.json({ ok: true, refundId: refund.id });
}
