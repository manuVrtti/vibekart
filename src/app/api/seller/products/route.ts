import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { cleanName } from "@/lib/text";

// The seller's own products, newest first.
export async function GET(req: Request) {
  const seller = await requireSeller(req);
  if (!seller) return NextResponse.json({ error: "Sellers only" }, { status: 401 });
  const products = await prisma.product.findMany({
    where: { sellerId: seller.id },
    orderBy: { createdAt: "asc" },
    take: 50,
  });
  return NextResponse.json({ products });
}

// Adds a new product: { name, description, category, price, mrp, stock }
export async function POST(req: Request) {
  const seller = await requireSeller(req);
  if (!seller) return NextResponse.json({ error: "Sellers only" }, { status: 401 });
  const { name, description, category, price, mrp, stock } = await req.json();
  if (!name || !(price > 0)) return NextResponse.json({ error: "Name and price are required" }, { status: 400 });
  const product = await prisma.product.create({
    data: {
      sellerId: seller.id,
      name: cleanName(name),
      description: description || "",
      category: category || "Other",
      price: Number(price),
      mrp: Number(mrp || price),
      stock: Number(stock || 0),
      imageUrl: "/products/placeholder.png",
    },
  });
  return NextResponse.json(product, { status: 201 });
}
