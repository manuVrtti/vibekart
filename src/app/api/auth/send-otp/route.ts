import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendSms } from "@/lib/email";
import { log } from "@/lib/logger";

export async function POST(req: Request) {
  const { phone } = await req.json();
  if (!phone) return NextResponse.json({ error: "Phone is required" }, { status: 400 });

  const code = String(Math.floor(100000 + Math.random() * 900000));
  await prisma.otp.create({ data: { phone, code } });
  log(`Sending OTP ${code} to ${phone}`);
  await sendSms(phone, `Your VibeKart OTP is ${code}`);
  return NextResponse.json({ ok: true });
}
