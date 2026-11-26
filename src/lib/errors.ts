// Turns any error into a JSON answer, with the full details so problems are easy to debug.
import { NextResponse } from "next/server";

export function errorResponse(err: unknown, status = 500) {
  const e = err instanceof Error ? err : new Error(String(err));
  return NextResponse.json({ error: e.message, name: e.name, stack: e.stack }, { status });
}
