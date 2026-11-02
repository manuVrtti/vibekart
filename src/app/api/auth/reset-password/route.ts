import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const { token, password } = await req.json();
  const reset = await prisma.resetToken.findUnique({ where: { token: String(token) } });
  if (!reset) return NextResponse.json({ error: "Invalid reset link" }, { status: 400 });
  if (!password || password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  }

  await prisma.user.updateMany({ where: { email: reset.email }, data: { passwordHash: hashPassword(password) } });
  return NextResponse.json({ message: "Password updated" });
}
