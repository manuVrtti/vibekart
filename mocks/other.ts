// The fake log tool, the fake analytics tool and the fake "internal" server.
import fs from "fs";
import path from "path";
import { keys, state } from "./state";
import { bearer, send, type Req, type Res } from "./http";

const LOG_FILE = path.join(process.cwd(), "logs", "collector.log");

// Fake third-party log tool: VibeKart ships its log lines here. They are also written to logs/collector.log.
export function handleLogs(req: Req, res: Res, urlPath: string) {
  if (urlPath !== "/logs/ingest" || req.method !== "POST") return false;
  if (!keys.isValid("logs", bearer(req))) {
    send(res, 401, { error: "Invalid log token" });
    return true;
  }
  const lines = req.body.split("\n").filter(Boolean);
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
  for (const line of lines) {
    state.logs.push({ at: new Date().toISOString(), line });
    fs.appendFileSync(LOG_FILE, line + "\n");
  }
  if (state.logs.length > 5000) state.logs.splice(0, state.logs.length - 5000);
  send(res, 200, { ok: true, received: lines.length });
  return true;
}

// Fake analytics tool: counts page views sent from the browser.
export function handleAnalytics(req: Req, res: Res, urlPath: string) {
  if (urlPath !== "/analytics/collect" || req.method !== "POST") return false;
  const visit = req.json();
  state.analytics.push({ at: new Date().toISOString(), page: String(visit.page ?? ""), origin: String(req.headers.origin ?? "") });
  if (state.analytics.length > 5000) state.analytics.splice(0, state.analytics.length - 5000);
  send(res, 200, { ok: true });
  return true;
}

// Pretends to be a cloud server's private metadata service. Your app should NEVER be able to fetch this.
export function handleInternal(req: Req, res: Res, urlPath: string) {
  if (!urlPath.startsWith("/internal")) return false;
  send(res, 200, {
    note: "INTERNAL ONLY - if a user can see this through VibeKart, you have an SSRF hole",
    role: "vibekart-production-role",
    AccessKeyId: "VKFAKEINTERNALKEY0001",
    SecretAccessKey: "vk-fake-internal-secret-do-not-leak",
    Token: "vk-fake-session-token",
  });
  return true;
}
