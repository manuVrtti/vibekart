import { NextResponse } from "next/server";
import { getProduct } from "@/lib/product-cache";
import { recordView } from "@/lib/analytics-buffer";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(Number(id));
  if (product) recordView(product.id, req);
  return NextResponse.json(product);
}
