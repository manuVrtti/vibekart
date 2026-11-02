import { NextResponse } from "next/server";

// Checks pending orders against Razorpay. Not built yet.
export async function POST(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  return NextResponse.json({ ok: true, checked: 0 });
}
