import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

// The logged-in user's orders.
export async function GET(req: Request) {
  const user = await getUser(req);
  const orders = await prisma.order.findMany({
    where: { userId: user!.id },
    include: { items: true },
    orderBy: { id: "desc" },
  });
  return NextResponse.json({ orders });
}
