import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function DELETE(req: Request, { params }: { params: Promise<{ productId: string }> }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { productId } = await params;
  await prisma.cartItem.deleteMany({ where: { userId: user.id, productId: Number(productId) } });
  return NextResponse.json({ ok: true });
}
