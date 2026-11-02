import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkPassword, createToken } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  const user = await prisma.user.findFirst({ where: { email } });
  if (!user || !checkPassword(password ?? "", user.passwordHash)) {
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });
  }
  const token = await createToken(user.id);
  return NextResponse.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
}
