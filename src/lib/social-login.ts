// "Continue with Google" and "Continue with GitHub". Uses the fake providers in mocks/ while developing.
import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "./db";
import { createToken, hashPassword } from "./auth";

const OAUTH_URL = process.env.OAUTH_BASE_URL || "http://localhost:4000/oauth";
const APP_URL = process.env.APP_URL || "http://localhost:3000";

export type Provider = "google" | "github";

// Sends the user to the provider's login page.
export function startSocialLogin(provider: Provider, clientId: string, scopes: string[]) {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${APP_URL}/api/auth/${provider}/callback`,
    response_type: "code",
    scope: scopes.join(" "),
  });
  return NextResponse.redirect(`${OAUTH_URL}/${provider}/authorize?${params}`);
}

// Asks the provider who just logged in.
async function getProfile(provider: Provider, code: string) {
  const tokenRes = await fetch(`${OAUTH_URL}/${provider}/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!tokenRes.ok) return null;
  const { access_token } = await tokenRes.json();
  const res = await fetch(`${OAUTH_URL}/${provider}/userinfo`, { headers: { authorization: `Bearer ${access_token}` } });
  return res.ok ? res.json() : null;
}

// The provider sends the user back here with a one-time code.
export async function finishSocialLogin(provider: Provider, req: Request) {
  const code = new URL(req.url).searchParams.get("code") ?? "";
  const profile = await getProfile(provider, code);
  if (!profile?.email) return NextResponse.redirect(`${APP_URL}/login`);

  // Same email as an existing account? Log them in to it. Otherwise make a new account.
  let user = await prisma.user.findFirst({ where: { email: profile.email } });
  if (!user) {
    user = await prisma.user.create({
      data: { email: profile.email, name: profile.name, passwordHash: hashPassword(crypto.randomUUID()) },
    });
  }

  const res = NextResponse.redirect(`${APP_URL}/login/done`);
  res.cookies.set("vk_token", await createToken(user.id), { path: "/" });
  return res;
}
