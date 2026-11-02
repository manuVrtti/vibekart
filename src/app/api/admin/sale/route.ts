import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

// Schedules a sale: { name, startsAt, endsAt } from the admin form.
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { name, startsAt, endsAt } = await req.json();
  const sale = await prisma.sale.create({
    data: { name, startsAt: new Date(startsAt), endsAt: new Date(endsAt) },
  });
  return NextResponse.json(sale, { status: 201 });
}
