// Fake Google and GitHub login. No real accounts needed.
//   GET  /oauth/<google|github>/authorize   the "Choose an account" page
//   POST /oauth/<google|github>/token       swaps the one-time code for an access token
//   GET  /oauth/<google|github>/userinfo    who the user is, and whether the provider verified their email
import crypto from "crypto";
import { bearer, send, sendHtml, type Req, type Res } from "./http";

type Profile = { sub: string; email: string; email_verified: boolean; name: string };

const NAMES: Record<string, string> = { google: "Google", github: "GitHub" };
const codes = new Map<string, Profile & { provider: string }>();
const tokens = new Map<string, Profile & { provider: string }>();

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Makes a one-time login code for a profile. Also used by the checks and attack scripts (/__admin/oauth/code).
export function createCode(provider: string, email: string, verified: boolean) {
  const code = crypto.randomBytes(16).toString("hex");
  const sub = crypto.createHash("sha256").update(`${provider}:${email}:${verified}`).digest("hex").slice(0, 16);
  codes.set(code, { provider, sub, email, email_verified: verified, name: email.split("@")[0] });
  return code;
}

// The page only ever sends people back to an app on this laptop.
function safeRedirect(value: string) {
  try {
    const url = new URL(value);
    return ["localhost", "127.0.0.1"].includes(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

export function handleOauth(req: Req, res: Res, path: string, query: URLSearchParams) {
  const match = path.match(/^\/oauth\/(google|github)\/(authorize|token|userinfo)$/);
  if (!match) return false;
  const [, provider, step] = match;

  if (step === "authorize") {
    const back = safeRedirect(query.get("redirect_uri") ?? "");
    if (!back) send(res, 400, { error: "redirect_uri must be an app on localhost" });
    else if (query.get("email")) {
      back.searchParams.set("code", createCode(provider, query.get("email")!.trim(), query.get("verified") === "yes"));
      if (query.get("state")) back.searchParams.set("state", query.get("state")!);
      res.writeHead(302, { location: back.toString() });
      res.end();
    } else sendHtml(res, accountPage(NAMES[provider], query));
  } else if (step === "token" && req.method === "POST") {
    const code = String(req.json().code);
    const profile = codes.get(code);
    codes.delete(code); // a code works once
    if (!profile || profile.provider !== provider) send(res, 400, { error: "invalid_grant" });
    else {
      const token = crypto.randomBytes(24).toString("hex");
      tokens.set(token, profile);
      send(res, 200, { access_token: token, token_type: "Bearer" });
    }
  } else if (step === "userinfo") {
    const profile = tokens.get(bearer(req) ?? "");
    if (!profile || profile.provider !== provider) send(res, 401, { error: "invalid_token" });
    else send(res, 200, { sub: profile.sub, email: profile.email, email_verified: profile.email_verified, name: profile.name });
  } else send(res, 404, { error: "Not found" });
  return true;
}

function accountPage(name: string, query: URLSearchParams) {
  const keep = ["redirect_uri", "state"]
    .map((k) => `<input type="hidden" name="${k}" value="${escapeHtml(query.get(k) ?? "")}">`)
    .join("");
  const scopes = (query.get("scope") ?? "").split(/\s+/).filter(Boolean).map((s) => `<li><code>${escapeHtml(s)}</code></li>`).join("");
  return `<!doctype html><html lang="en"><head><title>Fake ${name} login</title>
<style>body{font-family:sans-serif;max-width:480px;margin:3rem auto}label{display:block;margin:12px 0}input[type=email]{width:100%;padding:8px}button{padding:8px 16px}</style></head><body>
<h1>Fake ${name} login</h1>
<p>This is a practice page, not the real ${name}. Pretend to be any ${name} account.</p>
<p>VibeKart is asking for:</p><ul>${scopes}</ul>
<form>${keep}
<label>Email on this ${name} account <input type="email" name="email" value="usera@vibekart.test" required></label>
<label><input type="checkbox" name="verified" value="yes" checked> ${name} has verified this email (the owner clicked a link in their inbox)</label>
<button>Continue to VibeKart</button></form>
</body></html>`;
}
