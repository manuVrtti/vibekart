// Goes through "Continue with Google/GitHub" the way a browser would, using the fake providers in mocks/.
import { request, type Reply, type Session } from "./http";
import { mockPost } from "./mocks";

// Logs in as a provider account with this email. Returns who VibeKart thinks you are (null = not logged in).
export async function socialLogin(provider: "google" | "github", email: string, verified: boolean): Promise<{ user: any; start: Reply; finish?: Reply }> {
  const session: Session = { cookies: {} };
  const start = await request(`/api/auth/${provider}`, { session, redirect: "manual" });
  const location = start.headers.get("location");
  if (!location) return { user: null, start };
  const { code } = await mockPost("/oauth/code", { provider, email, verified });
  const params = new URLSearchParams({ code });
  const state = new URL(location).searchParams.get("state");
  if (state) params.set("state", state);
  const finish = await request(`/api/auth/${provider}/callback?${params}`, { session, redirect: "manual" });
  const me = await request("/api/auth/me", { session });
  return { user: me.status === 200 ? me.json : null, start, finish };
}
