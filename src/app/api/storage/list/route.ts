import { NextResponse } from "next/server";
import { listFiles } from "@/lib/storage";

// Lists every file in a bucket: /api/storage/list?bucket=public
export async function GET(req: Request) {
  const bucket = new URL(req.url).searchParams.get("bucket") || "public";
  return NextResponse.json({ bucket, files: await listFiles(bucket) });
}
