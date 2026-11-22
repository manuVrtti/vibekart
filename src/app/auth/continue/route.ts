import { NextResponse } from "next/server";

// After login, sends the user back to where they were: /auth/continue?next=/orders
export async function GET(req: Request) {
  const next = new URL(req.url).searchParams.get("next") || "/";
  return NextResponse.redirect(new URL(next, req.url));
}
