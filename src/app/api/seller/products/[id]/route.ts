import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSeller } from "@/lib/auth";

// Updates price, stock or name of one product.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const seller = await requireSeller(req);
  if (!seller) return NextResponse.json({ error: "Sellers only" }, { status: 401 });

  const { id } = await params;
  const { name, price, mrp, stock } = await req.json();
  const product = await prisma.product.update({
    where: { id: Number(id) },
    data: { name, price, mrp, stock },
  });
  return NextResponse.json(product);
}
