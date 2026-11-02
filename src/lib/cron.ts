// Scheduled jobs.
import { prisma } from "./db";
import { sendEmail } from "./email";
import { log } from "./logger";

// Emails the admin a summary of the last 24 hours of orders.
export async function runDailyDigest() {
  log("Daily digest started");
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const orders = await prisma.order.findMany({ where: { createdAt: { gte: since } } });
  const revenue = orders.reduce((sum, o) => sum + o.total, 0);
  const admin = await prisma.user.findFirst({ where: { role: "admin" } });
  if (admin) {
    await sendEmail(admin.email, "VibeKart daily digest", `${orders.length} orders, Rs. ${revenue} revenue.`);
  }
  log(`Daily digest finished: ${orders.length} orders`);
  return { orders: orders.length, revenue };
}
