import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

// Schedules a sale: { name, startsAt, endsAt } from the admin form.
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { name, startsAt, endsAt } = await req.json();
  // The form sends times like "2026-12-25T00:00". We always store UTC.
  const toUtc = (value: string) => new Date(value.endsWith("Z") ? value : `${value}Z`);
  const sale = await prisma.sale.create({
    data: { name, startsAt: toUtc(startsAt), endsAt: toUtc(endsAt) },
  });
  return NextResponse.json(sale, { status: 201 });
}
