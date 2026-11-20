// Talking to VibeKart from a check: plain requests and logging in.
// Login works both before and after Day 4: we keep the token from the JSON reply (old way)
// AND any cookies the server sets (new way), and send both back.
import { BASE_URL } from "./target";

export type Session = { token?: string; cookies: Record<string, string> };

export type Reply = { status: number; headers: Headers; text: string; json: any };

type Options = {
  method?: string;
  body?: unknown;
  session?: Session;
  headers?: Record<string, string>;
  redirect?: "follow" | "manual";
};

export function sessionHeaders(session?: Session): Record<string, string> {
  if (!session) return {};
  const headers: Record<string, string> = {};
  if (session.token) headers.authorization = `Bearer ${session.token}`;
  const cookie = Object.entries(session.cookies).map(([k, v]) => `${k}=${v}`).join("; ");
  if (cookie) headers.cookie = cookie;
  // Day 6 CSRF protection: echo the CSRF cookie back in a header, like the real page does.
  if (session.cookies.vk_csrf) headers["x-csrf-token"] = session.cookies.vk_csrf;
  return headers;
}

function saveCookies(session: Session | undefined, headers: Headers) {
  if (!session) return;
  for (const line of headers.getSetCookie()) {
    const [pair] = line.split(";");
    const index = pair.indexOf("=");
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (value === "" || /max-age=0/i.test(line)) delete session.cookies[name];
    else session.cookies[name] = value;
  }
}

// The dev server can be busy for a few seconds (for example right after a build).
// If it can't be reached at all, wait a moment and try again, up to 10 times.
async function fetchWithRetry(url: string, init: RequestInit) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url, init);
    } catch (err) {
      if (attempt >= 10) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
}

// Each check pretends to come from its own IP address (x-forwarded-for), so one day's
// login limits never lock out another day's check.
let clientIp = "198.51.100.1";
export function setClientIp(ip: string) {
  clientIp = ip;
}

export async function request(path: string, options: Options = {}): Promise<Reply> {
  const isJson = options.body !== undefined && !(options.body instanceof FormData);
  const res = await fetchWithRetry(BASE_URL + path, {
    method: options.method ?? "GET",
    redirect: options.redirect ?? "follow",
    headers: {
      origin: BASE_URL,
      "x-forwarded-for": clientIp,
      ...(isJson ? { "content-type": "application/json" } : {}),
      ...sessionHeaders(options.session),
      ...options.headers,
    },
    body: options.body === undefined ? undefined : isJson ? JSON.stringify(options.body) : (options.body as FormData),
  });
  saveCookies(options.session, res.headers);
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    // not JSON; that's fine
  }
  return { status: res.status, headers: res.headers, text, json };
}

// Logs in with email and password. Returns a session to pass to request().
export async function login(email: string, password: string): Promise<Session> {
  const session: Session = { cookies: {} };
  const reply = await request("/api/auth/login", { method: "POST", body: { email, password }, session });
  if (reply.status >= 400) throw new Error(`Could not log in as ${email} (status ${reply.status})`);
  if (reply.json?.token) session.token = reply.json.token;
  return session;
}

// The fake accounts from prisma/seed.ts.
export const ACCOUNTS = {
  admin: { email: "admin@vibekart.test", password: "Admin@123" },
  seller: { email: "seller@vibekart.test", password: "Seller@123" },
  userA: { email: "usera@vibekart.test", password: "UserA@123" },
  userB: { email: "userb@vibekart.test", password: "UserB@123" },
  checker: { email: "checker@vibekart.test", password: "Checker@123" },
};

const sessions = new Map<string, Session>();

// Logs in once per account per run and reuses the session.
export async function loginAs(account: keyof typeof ACCOUNTS) {
  if (!sessions.has(account)) {
    const { email, password } = ACCOUNTS[account];
    sessions.set(account, await login(email, password));
  }
  return sessions.get(account)!;
}
