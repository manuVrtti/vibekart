// Small helpers for the mock services' HTTP handling.
import type { IncomingMessage, ServerResponse } from "http";

export type Req = IncomingMessage & { body: string; json: () => any; url: string };
export type Res = ServerResponse;

export function send(res: Res, status: number, data: unknown) {
  res.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*" });
  res.end(JSON.stringify(data));
}

export function sendHtml(res: Res, html: string) {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
}

export function bearer(req: Req) {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : undefined;
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
