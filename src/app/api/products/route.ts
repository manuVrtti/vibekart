import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Lists products, newest first. ?page=1&limit=24
export async function GET(req: Request) {
  const url = new URL(req.url);
  const page = Number(url.searchParams.get("page") || 1);
  const limit = Number(url.searchParams.get("limit") || 24);
  const category = url.searchParams.get("category");

  const products = await prisma.product.findMany({
    where: category ? { category } : {},
    orderBy: { id: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });

  const withSellers = [];
  for (const product of products) {
    const seller = await prisma.seller.findUnique({ where: { id: product.sellerId } });
    withSellers.push({ ...product, sellerName: seller?.storeName });
  }
  return NextResponse.json({ page, products: withSellers });
}
