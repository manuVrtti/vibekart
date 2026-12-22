// Day 4 · Logins attackers love (Authentication & social login)
// Check passes when: Hashes are bcrypt or argon2, cookie flags set, expired and reused tokens rejected,
// old session gets 401 after logout. 20 wrong logins get 429 or a lock, OTP sends throttled,
// reset link works once, same response for known and unknown emails, the fake Google/GitHub login can't
// take over another user's account.
import { SignJWT, decodeJwt } from "jose";
import { fail, pass, type DayCheck } from "./lib/runner";
import { ACCOUNTS, copySession, findJwt, login, refresh, request, setClientIp, type Session } from "./lib/http";
import { sql } from "./lib/db";
import { socialLogin } from "./lib/social";
import { MOCKS_URL } from "./lib/target";

const isModernHash = (hash: string) => /^\$2[aby]?\$/.test(hash) || hash.startsWith("$argon2");
const randomDigits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const loginChecker = () => login(ACCOUNTS.checker.email, ACCOUNTS.checker.password);

// Who am I? 200 if the session works, 401 if not.
const whoAmI = (session: Session) => request("/api/auth/me", { session });

// Reads the newest reset link sent to an address from the mock email inbox (waits up to 15 s).
async function latestResetToken(email: string, after: number) {
  for (let i = 0; i < 30; i++) {
    const inbox = await (await fetch(`${MOCKS_URL}/__admin/email?to=${encodeURIComponent(email)}`)).json();
    const message = [...inbox.messages].reverse().find((m: any) => Date.parse(m.at) >= after && /token=/.test(m.text));
    if (message) return message.text.match(/token=([\w-]+)/)?.[1] as string;
    await sleep(500);
  }
  return null;
}

// Removes "requestId" fields so two replies can be compared fairly.
const withoutIds = (json: any) => JSON.stringify(json, (key, value) => (key === "requestId" ? undefined : value));

const check: DayCheck = {
  day: 4,
  title: "Logins attackers love",
  items: [
    {
      part: "A",
      title: "Passwords are hashed with bcrypt or argon2 (old ones re-hashed at login, new signups too)",
      hint: "Hash with bcrypt or argon2. When an old MD5 user logs in successfully, re-hash their password with the new algorithm.",
      async run() {
        await loginChecker();
        const [old] = await sql("SELECT password_hash FROM users WHERE email = $1", [ACCOUNTS.checker.email]);
        if (!isModernHash(old.password_hash)) return fail(`After login, the checker's hash still looks like "${old.password_hash.slice(0, 12)}..." (MD5?).`);
        const email = `day4-${Date.now()}@vibekart.test`;
        const signup = await request("/api/auth/signup", {
          method: "POST",
          body: { email, name: "Day Four", password: "Day4@Check123", phone: `9${randomDigits(9)}`, turnstileToken: "XXXX.DUMMY.TOKEN.XXXX" },
          headers: { "cf-turnstile-response": "XXXX.DUMMY.TOKEN.XXXX" },
        });
        if (signup.status >= 400) return fail(`Signing up a new user failed with status ${signup.status}.`);
        const [fresh] = await sql("SELECT password_hash FROM users WHERE email = $1", [email]);
        await sql("DELETE FROM users WHERE email = $1", [email]).catch(() => {});
        if (!fresh) return fail("The new signup was not saved in the users table.");
        return isModernHash(fresh.password_hash) ? pass() : fail("A new signup's password is not hashed with bcrypt or argon2.");
      },
    },
    {
      part: "A",
      title: "The login cookie is HttpOnly, Secure and SameSite=Lax (or Strict)",
      hint: "Set the session in a cookie from the server with HttpOnly, Secure and SameSite=Lax. Stop saving the token in localStorage.",
      async run() {
        const reply = await request("/api/auth/login", { method: "POST", body: { email: ACCOUNTS.checker.email, password: ACCOUNTS.checker.password } });
        const cookies = reply.headers.getSetCookie().filter((c) => !/^[^=]*csrf/i.test(c));
        if (!cookies.length) return fail("Login sets no cookie. The token is handed to the page, which keeps it where any script can read it.");
        const bad = cookies.filter((c) => !/;\s*httponly/i.test(c) || !/;\s*secure/i.test(c) || !/;\s*samesite=(lax|strict)/i.test(c));
        return bad.length ? fail(`Cookie "${bad[0].split("=")[0]}" is missing HttpOnly, Secure or SameSite=Lax.`) : pass();
      },
    },
    {
      part: "A",
      title: "Login tokens expire (within an hour) and an expired token is rejected",
      hint: "Give access tokens a short expiry (15 minutes) and refresh them with a refresh token.",
      async run() {
        const session = await loginChecker();
        const jwt = findJwt(session);
        if (!jwt) return fail("Could not find the login token (a JWT) in the login reply or its cookies.");
        const claims = decodeJwt(jwt.value);
        if (!claims.exp) return fail("The login token has no expiry (no exp claim). It works forever.");
        const life = claims.exp - (claims.iat ?? Math.floor(Date.now() / 1000));
        if (life > 3600) return fail(`The login token lasts ${Math.round(life / 60)} minutes. Aim for 15.`);
        const now = Math.floor(Date.now() / 1000);
        const expired = await new SignJWT({ ...claims, iat: now - 3600, exp: now - 60 })
          .setProtectedHeader({ alg: "HS256" })
          .sign(new TextEncoder().encode(process.env.AUTH_SECRET || "vibekart-dev-secret"));
        const old: Session = jwt.cookie ? { cookies: { ...session.cookies, [jwt.cookie]: expired } } : { token: expired, cookies: {} };
        const reply = await whoAmI(old);
        return reply.status === 401 ? pass() : fail(`An expired token still works (status ${reply.status}).`);
      },
    },
    {
      part: "A",
      title: "A refresh token works once: reusing an old one is rejected",
      hint: "Hand out a new refresh token on every refresh, and reject (401) any refresh token that was already used.",
      async run() {
        const session = await loginChecker();
        const before = copySession(session);
        const first = await refresh(session);
        if (first.status >= 400) return fail(`Refreshing a fresh login failed with status ${first.status}.`);
        const reused = await refresh(before);
        return reused.status === 401 || reused.status === 403 ? pass() : fail(`Reusing the old refresh token still works (status ${reused.status}).`);
      },
    },
    {
      part: "A",
      title: "After logout, the old session gets 401",
      hint: "Logout must end the session on the server (delete or revoke it), not just clear the browser.",
      async run() {
        const session = await loginChecker();
        const saved = copySession(session);
        await request("/api/auth/logout", { method: "POST", session });
        const reply = await whoAmI(saved);
        return reply.status === 401 ? pass() : fail(`The old session still works after logout (status ${reply.status}).`);
      },
    },
    {
      part: "B",
      title: "20 wrong passwords in a row get 429 or a lockout",
      hint: "Limit login tries per account (5 per 15 minutes) and per IP (20), with a growing temporary lockout.",
      async run() {
        setClientIp(`203.0.113.${1 + Math.floor(Math.random() * 250)}`); // a fresh IP, so only the account limit counts
        try {
          for (let i = 0; i < 20; i++) {
            const reply = await request("/api/auth/login", { method: "POST", body: { email: ACCOUNTS.victim.email, password: `wrong-${i}` } });
            if (reply.status === 429 || reply.status === 423 || /lock/i.test(reply.text)) return pass();
          }
          return fail("All 20 wrong passwords were answered normally. Nothing slows an attacker down.");
        } finally {
          setClientIp("198.51.100.14");
        }
      },
    },
    {
      part: "B",
      title: "OTP sends are throttled: the 4th within 10 minutes gets 429",
      hint: "Allow 3 OTP sends per phone number per 10 minutes. Return 429 after that.",
      async run() {
        const phone = `9${randomDigits(9)}`;
        for (let i = 1; i <= 4; i++) {
          const reply = await request("/api/auth/send-otp", { method: "POST", body: { phone } });
          if (i < 4 && reply.status >= 400) return fail(`OTP send #${i} failed with status ${reply.status}; the first 3 should work.`);
          if (i === 4) return reply.status === 429 ? pass() : fail(`The 4th OTP send got status ${reply.status}.`);
        }
        return fail("unreachable");
      },
    },
    {
      part: "B",
      title: "A password reset link works once, then stops working",
      hint: "Mark a reset token as used when it's used, and give it a 15-minute expiry.",
      async run() {
        const email = ACCOUNTS.reset.email;
        const startedAt = Date.now() - 1000;
        await request("/api/auth/forgot-password", { method: "POST", body: { email } });
        const token = await latestResetToken(email, startedAt);
        if (!token) return fail("No reset email arrived in the mock inbox (http://localhost:4000/console).");
        const body = { token, password: ACCOUNTS.reset.password };
        const first = await request("/api/auth/reset-password", { method: "POST", body });
        if (first.status >= 400) return fail(`Using the reset link the first time failed with status ${first.status}.`);
        const second = await request("/api/auth/reset-password", { method: "POST", body });
        return second.status >= 400 ? pass() : fail("The same reset link worked a second time.");
      },
    },
    {
      part: "B",
      title: "Forgot password answers the same for a known and an unknown email",
      hint: "Always reply with the same status and message, e.g. \"If that email exists, we sent a link\".",
      async run() {
        const known = await request("/api/auth/forgot-password", { method: "POST", body: { email: ACCOUNTS.reset.email } });
        const unknown = await request("/api/auth/forgot-password", { method: "POST", body: { email: `nobody-${Date.now()}@vibekart.test` } });
        if (known.status !== unknown.status) return fail(`Known email got ${known.status}, unknown got ${unknown.status}. Attackers can tell who has an account.`);
        return withoutIds(known.json) === withoutIds(unknown.json) ? pass() : fail("The messages differ for known and unknown emails.");
      },
    },
    {
      part: "B",
      title: "Google and GitHub login can't take over another user's account",
      hint: "In src/lib/social-login.ts, only log in to an existing account when the provider says email_verified is true.",
      async run() {
        for (const provider of ["google", "github"] as const) {
          const name = provider === "google" ? "Google" : "GitHub";
          const attack = await socialLogin(provider, ACCOUNTS.userB.email, false);
          if (attack.user?.email === ACCOUNTS.userB.email) return fail(`A ${name} account with user B's email, never verified, was logged in as user B.`);
          // The login must still work for honest people.
          const email = `day4-${provider}-${Date.now()}@vibekart.test`;
          const honest = await socialLogin(provider, email, true);
          await sql("DELETE FROM users WHERE email = $1", [email]).catch(() => {});
          if (honest.user?.email !== email) return fail(`A new user with a verified ${name} email could not log in.`);
        }
        return pass();
      },
    },
  ],
};

export default check;
