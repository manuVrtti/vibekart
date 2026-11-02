import { NextResponse } from "next/server";

// The browser deletes its saved token, so there is nothing to do here.
export async function POST() {
  return NextResponse.json({ ok: true });
}
