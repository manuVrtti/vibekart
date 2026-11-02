import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const items = await prisma.cartItem.findMany({
    where: { userId: user.id },
    include: { product: true },
    orderBy: { id: "asc" },
  });
  return NextResponse.json({ items });
}

// Adds a product to the cart: { productId, qty }
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { productId, qty } = await req.json();
  if (!Number.isInteger(productId) || !Number.isInteger(qty) || qty < 1 || qty > 10) {
    return NextResponse.json({ error: "Invalid product or quantity" });
  }
  const item = await prisma.cartItem.upsert({
    where: { userId_productId: { userId: user.id, productId } },
    update: { qty },
    create: { userId: user.id, productId, qty },
  });
  return NextResponse.json(item);
}
