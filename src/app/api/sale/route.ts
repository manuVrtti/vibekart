import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// The next (or current) sale, for the countdown on the home page.
export async function GET() {
  const sale = await prisma.sale.findFirst({ where: { endsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" } });
  if (!sale) return NextResponse.json({ sale: null });
  const live = sale.startsAt <= new Date();
  return NextResponse.json({ sale: { ...sale, live } });
}
