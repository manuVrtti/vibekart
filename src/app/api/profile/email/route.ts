import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

// Changes the logged-in user's email: { email }
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { email } = await req.json();
  if (!email || !String(email).includes("@")) return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
  await prisma.user.update({ where: { id: user.id }, data: { email: String(email) } });
  return NextResponse.json({ ok: true, email });
}
