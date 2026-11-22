import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { saveFile, publicUrl } from "@/lib/storage";
import { makeThumbnail } from "@/lib/thumbs";

// Uploads a product image (form field "file") for product "productId".
export async function POST(req: Request) {
  const seller = await requireSeller(req);
  if (!seller) return NextResponse.json({ error: "Sellers only" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  const productId = Number(form.get("productId"));
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });

  const filePath = `products/${Date.now()}-${file.name}`;
  await saveFile("public", filePath, Buffer.from(await file.arrayBuffer()));
  await makeThumbnail(filePath);
  if (productId) await prisma.product.update({ where: { id: productId }, data: { imageUrl: publicUrl(filePath) } });
  return NextResponse.json({ url: publicUrl(filePath) }, { status: 201 });
}
