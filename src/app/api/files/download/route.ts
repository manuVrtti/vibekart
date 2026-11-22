import path from "path";
import fs from "fs/promises";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { STORAGE_DIR } from "@/lib/storage";

// Downloads an invoice: /api/files/download?name=invoice-12.pdf
export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const name = new URL(req.url).searchParams.get("name") || "";
  try {
    const data = await fs.readFile(path.join(STORAGE_DIR, "public", "invoices", name));
    return new Response(new Uint8Array(data), {
      headers: { "content-type": "application/octet-stream", "content-disposition": `attachment; filename="${path.basename(name)}"` },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
