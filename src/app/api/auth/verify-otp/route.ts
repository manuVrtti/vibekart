import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createToken } from "@/lib/auth";

export async function POST(req: Request) {
  const { phone, code } = await req.json();
  const otp = await prisma.otp.findFirst({ where: { phone, code }, orderBy: { id: "desc" } });
  if (!otp) return NextResponse.json({ error: "Wrong code" }, { status: 401 });

  const user = await prisma.user.findFirst({ where: { phone } });
  if (!user) return NextResponse.json({ error: "No account with that phone" }, { status: 404 });
  const token = await createToken(user.id);
  return NextResponse.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
}
