import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reviews = await prisma.review.findMany({
    where: { productId: Number(id) },
    include: { user: { select: { name: true } } },
    orderBy: { id: "desc" },
  });
  return NextResponse.json(reviews);
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { id } = await params;
  const { rating, body } = await req.json();
  const review = await prisma.review.create({
    data: { productId: Number(id), userId: user.id, rating: Number(rating), body: String(body) },
  });
  return NextResponse.json(review, { status: 201 });
}
