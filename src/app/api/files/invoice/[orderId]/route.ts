import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { readFile } from "@/lib/storage";

export async function GET(req: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { orderId } = await params;
  try {
    const pdf = await readFile("public", `invoices/${Number(orderId)}.pdf`);
    return new Response(new Uint8Array(pdf), { headers: { "content-type": "application/pdf" } });
  } catch {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }
}
