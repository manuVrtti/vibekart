import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const users = await prisma.user.findMany({ orderBy: { id: "asc" }, take: 100 });
  return NextResponse.json({ users });
}
