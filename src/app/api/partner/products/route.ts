import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { errorResponse } from "@/lib/errors";

// Product feed for partner apps. Send your key in the x-api-key header.
export async function GET(req: Request) {
  const key = req.headers.get("x-api-key");
  const apiKey = key ? await prisma.apiKey.findUnique({ where: { key } }) : null;
  if (!apiKey || !apiKey.active) return NextResponse.json({ error: "Invalid API key" }, { status: 401 });

  try {
    const page = Number(new URL(req.url).searchParams.get("page") || 1);
    const products = await prisma.product.findMany({ orderBy: { id: "asc" }, skip: (page - 1) * 50, take: 50 });
    return NextResponse.json({ page, products });
  } catch (err) {
    return errorResponse(err);
  }
}
