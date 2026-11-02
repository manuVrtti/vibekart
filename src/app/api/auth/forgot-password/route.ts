import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";

export async function POST(req: Request) {
  const { email } = await req.json();
  const user = await prisma.user.findFirst({ where: { email } });
  if (!user) return NextResponse.json({ error: "No account with that email" }, { status: 404 });

  const token = crypto.randomBytes(16).toString("hex");
  await prisma.resetToken.create({ data: { email: user.email, token } });
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  await sendEmail(user.email, "Reset your password", `Reset link: ${appUrl}/reset-password?token=${token}`);
  return NextResponse.json({ message: "Reset link sent to your email" });
}
