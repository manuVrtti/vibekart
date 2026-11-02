import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createToken, hashPassword } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, name, password, phone } = await req.json();
  if (!email || !name || !password) {
    return NextResponse.json({ error: "Email, name and password are required" }, { status: 400 });
  }

  const existing = await prisma.user.findFirst({ where: { email } });
  if (existing) return NextResponse.json({ error: "Email already registered" }, { status: 409 });

  const user = await prisma.user.create({
    data: { email, name, phone, passwordHash: hashPassword(password) },
  });
  const token = await createToken(user.id);
  return NextResponse.json(
    { token, user: { id: user.id, email: user.email, name: user.name, role: user.role } },
    { status: 201 },
  );
}
