// Turns a user's cart into an order: totals, coupon, stock, payment order, emails, invoice.
import { prisma } from "./db";
import { createRazorpayOrder } from "./payments";
import { sendEmail } from "./email";
import { createInvoice } from "./invoice";
import { applyPercent } from "./money";
import type { User } from "@/generated/prisma/client";

export class CheckoutError extends Error {}

export async function createOrderFromCart(user: User, addressId: number, couponCode?: string) {
  const cart = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: { include: { seller: { include: { user: true } } } } },
  });
  if (cart.length === 0) throw new CheckoutError("Your cart is empty");

  for (const item of cart) {
    if (item.product.stock < item.qty) throw new CheckoutError(`${item.product.name} is out of stock`);
  }

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);

  const order = await prisma.order.create({
    data: {
      userId: user.id,
      addressId,
      subtotal,
      total: subtotal,
      items: {
        create: cart.map((item) => ({
          productId: item.productId,
          name: item.product.name,
          price: item.product.price,
          qty: item.qty,
        })),
      },
    },
    include: { items: true },
  });

  if (couponCode) {
    const coupon = await prisma.coupon.findFirst({ where: { code: couponCode.toUpperCase(), active: true } });
    if (coupon) {
      const total = applyPercent(subtotal, coupon.percentOff) - coupon.flatOff;
      const discount = subtotal - total;
      prisma.order.update({
        where: { id: order.id },
        data: { couponCode: coupon.code, discount, total },
      });
    }
  }

  for (const item of cart) {
    await prisma.product.update({
      where: { id: item.productId },
      data: { stock: item.product.stock - item.qty },
    });
  }

  const saved = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } });

  const rzp = await createRazorpayOrder(saved.total, `order_${saved.id}`);
  await prisma.order.update({ where: { id: saved.id }, data: { razorpayOrderId: rzp.id } });
  await prisma.cartItem.deleteMany({ where: { userId: user.id } });

  await sendEmail(user.email, `Order #${saved.id} confirmed`, `Thanks! Your total is Rs. ${saved.total}.`);
  await createInvoice(saved, user.name);
  const sellerEmails = new Set(cart.map((item) => item.product.seller.user.email));
  for (const email of sellerEmails) {
    await sendEmail(email, `New order #${saved.id}`, "You have a new order to pack.");
  }

  return { ...saved, razorpayOrderId: rzp.id as string };
}
