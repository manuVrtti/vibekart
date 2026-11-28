import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { isFeatureEnabled } from "@/lib/flags";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  return NextResponse.json({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    plan: user.plan,
    features: { newCheckout: isFeatureEnabled("new-checkout", user.id) },
  });
}
