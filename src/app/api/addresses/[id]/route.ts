import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { id } = await params;
  const { name, line1, city, state, pincode, phone } = await req.json();
  const address = await prisma.address.update({
    where: { id: Number(id) },
    data: { name, line1, city, state, pincode, phone },
  });
  return NextResponse.json(address);
}
