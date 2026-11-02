import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";

// Razorpay calls this when a payment is captured.
export async function POST(req: Request) {
  const event = await req.json();
  if (event.event === "payment.captured") {
    const payment = event.payload.payment.entity;
    const order = await prisma.order.findFirst({ where: { razorpayOrderId: payment.order_id } });
    if (order) {
      await prisma.payment.create({
        data: { orderId: order.id, razorpayPaymentId: payment.id, amount: payment.amount / 100, status: "captured" },
      });
      await prisma.order.update({ where: { id: order.id }, data: { status: "paid" } });
      if (payment.email) await sendEmail(payment.email, `Payment received for order #${order.id}`, "Thank you!");
    }
  }
  return NextResponse.json({ ok: true });
}
