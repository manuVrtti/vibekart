import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Searches product names. /api/search?q=phone
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") || "";
  const products = await prisma.$queryRawUnsafe(
    `SELECT id, name, price, image_url AS "imageUrl", category FROM products WHERE name ILIKE '%${q}%' ORDER BY id LIMIT 20`,
  );
  return NextResponse.json({ q, products });
}
