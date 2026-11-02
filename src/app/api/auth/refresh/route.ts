import { NextResponse } from "next/server";
import { getUser, tokenFromRequest } from "@/lib/auth";

// Keeps the user logged in: hands back a token they can keep using.
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  return NextResponse.json({ token: tokenFromRequest(req) });
}
