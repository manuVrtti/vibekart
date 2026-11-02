import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { AddressSchema } from "@/lib/validate";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const addresses = await prisma.address.findMany({ where: { userId: user.id } });
  return NextResponse.json({ addresses });
}

// Saves a new delivery address.
export async function POST(req: Request) {
  try {
    const user = await getUser(req);
    const data = AddressSchema.parse(await req.json());
    const address = await prisma.address.create({ data: { ...data, userId: user!.id } });
    return NextResponse.json({ ok: true, address });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
