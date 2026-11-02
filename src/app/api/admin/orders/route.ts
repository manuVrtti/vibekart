import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const orders = await prisma.order.findMany({ orderBy: { id: "desc" }, take: 50, include: { payments: true } });
  return NextResponse.json({ orders });
}
