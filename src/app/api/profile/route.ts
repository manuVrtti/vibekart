import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  return NextResponse.json({ id: user.id, email: user.email, name: user.name, phone: user.phone, role: user.role, plan: user.plan });
}

// Updates the profile with whatever the form sends.
export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const body = await req.json();
  const updated = await prisma.user.update({ where: { id: user.id }, data: { ...body } });
  return NextResponse.json({ id: updated.id, email: updated.email, name: updated.name, phone: updated.phone, role: updated.role });
}
