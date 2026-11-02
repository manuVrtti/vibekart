// Login helpers: password hashing, tokens and "who is calling?".
import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "./db";

const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "vibekart-dev-secret");

export function hashPassword(password: string) {
  return crypto.createHash("md5").update(password).digest("hex");
}

export function checkPassword(password: string, hash: string) {
  return hashPassword(password) === hash;
}

// Logged-in sessions, kept in server memory: session id -> user id.
const g = globalThis as unknown as { vkSessions?: Map<string, number> };
const sessions = (g.vkSessions ??= new Map<string, number>());

export async function createToken(userId: number) {
  const sid = crypto.randomUUID();
  sessions.set(sid, userId);
  return new SignJWT({ sid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .sign(secret);
}

export async function userFromToken(token: string | undefined | null) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    const userId = sessions.get(String(payload.sid));
    if (!userId) return null;
    return prisma.user.findUnique({ where: { id: userId } });
  } catch {
    return null;
  }
}

// Reads the token from "Authorization: Bearer ..." or the vk_token cookie.
export function tokenFromRequest(req: Request) {
  const header = req.headers.get("authorization");
  if (header?.startsWith("Bearer ")) return header.slice(7);
  const cookie = req.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)vk_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function getUser(req: Request) {
  return userFromToken(tokenFromRequest(req));
}

// Returns the seller record if the caller is a logged-in seller.
export async function requireSeller(req: Request) {
  const user = await getUser(req);
  if (!user || user.role !== "seller") return null;
  return prisma.seller.findUnique({ where: { userId: user.id } });
}
