import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";

// A small Supabase-style data API for client pages: GET /api/data/orders
// Pages call it with the public key (NEXT_PUBLIC_DATA_KEY) in the "apikey" header.
// Queries run as the restricted database role vibekart_anon, never as the app's owner role.
const TABLES: Record<string, string> = {
  products: "id, name, price, category",
  orders: "id, user_id, status, total, created_at",
  addresses: "id, user_id, name, line1, city, state, pincode, phone",
  users: "id, name, email, phone, role, plan",
};

export async function GET(req: Request, { params }: { params: Promise<{ table: string }> }) {
  if (req.headers.get("apikey") !== process.env.NEXT_PUBLIC_DATA_KEY) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }
  const { table } = await params;
  const columns = TABLES[table];
  if (!columns) return NextResponse.json({ error: "Unknown table" }, { status: 404 });

  const user = await getUser(req);
  const rows = await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET LOCAL ROLE vibekart_anon");
    // Tells the database who is asking, for row-level security policies.
    await tx.$executeRaw`SELECT set_config('request.user_id', ${user ? String(user.id) : ""}, true)`;
    return tx.$queryRawUnsafe(`SELECT ${columns} FROM ${table} ORDER BY id LIMIT 100`);
  });
  return NextResponse.json(rows);
}
