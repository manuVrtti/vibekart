import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { saveFile, publicUrl } from "@/lib/storage";

// "Import image from a link": { url, productId }. Downloads the image and saves it.
export async function POST(req: Request) {
  const seller = await requireSeller(req);
  if (!seller) return NextResponse.json({ error: "Sellers only" }, { status: 401 });
  const { url, productId } = await req.json();
  if (!url) return NextResponse.json({ error: "url is required" }, { status: 400 });

  const res = await fetch(url);
  const data = Buffer.from(await res.arrayBuffer());
  const filePath = `products/${Date.now()}-imported`;
  await saveFile("public", filePath, data);
  if (productId) await prisma.product.update({ where: { id: Number(productId) }, data: { imageUrl: publicUrl(filePath) } });
  return NextResponse.json({ url: publicUrl(filePath), bytes: data.length, preview: data.toString("utf8", 0, 300) }, { status: 201 });
}
