import { NextResponse } from "next/server";
import { readFile } from "@/lib/storage";

const TYPES: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml" };

// Serves files from the public bucket: /api/storage/public/<path>
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const filePath = path.join("/");
  try {
    const data = await readFile("public", filePath);
    const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
    return new Response(new Uint8Array(data), { headers: { "content-type": TYPES[ext] ?? "application/octet-stream" } });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
