import { NextResponse } from "next/server";
import { runDailyDigest } from "@/lib/cron";

// Vercel Cron calls this once a day (see vercel.json).
export async function GET(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  return NextResponse.json(await runDailyDigest());
}
