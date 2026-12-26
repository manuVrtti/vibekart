# Day 4 · Logins attackers love (Authentication & social login)

_Module 2 · Security (Days 4–6)_

Check command: `npm run check:day4` (covers Part A and Part B)

You can do Part A and Part B in two sittings. After Part A, the Part B items are still red. That is expected.

_Storing passwords and sessions safely, then defending the login, OTP, reset and Google/GitHub flows attackers hit first._

## Part A · Passwords and sessions
Hook: 2019: Facebook said it had stored hundreds of millions of passwords in plain text in internal systems. In 2024 Ireland’s data regulator fined Meta €91 million for it.

| Topic | What it does | Take care of |
|---|---|---|
| Authentication | Proves who the user is. | Use a proven auth library or provider. Don’t hand-roll login. |
| Hashing vs encryption (password hashing) | Hashing is one-way; encryption can be reversed. Passwords are hashed. | Use bcrypt or argon2. Never MD5, SHA-1 or plain text. |
| Salting | Adds random data to each password so equal passwords hash differently. | bcrypt and argon2 salt for you. Don’t build your own. |
| Session management and expiry | Keeps a user logged in for a limited time. | Sessions must expire, and logout must end them on the server. |
| Cookie flags | HttpOnly, Secure and SameSite protect the session cookie. | Don’t keep tokens in localStorage, where any script can read them. |
| Token expiration, refresh and rotation | Short access tokens plus refresh tokens that change on every use. | A reused old refresh token must be rejected. |

Learner prompt:
```
Review how this app stores passwords and sessions. Switch password hashing to argon2 or bcrypt and re-hash old hashes on the next login. Store the session in an HttpOnly, Secure, SameSite=Lax cookie instead of localStorage. Make access tokens expire in 15 minutes with a rotating refresh token, and make logout revoke the session on the server. List any place a password or token could end up in logs.
```
Lab steps:
- Break it: run the provided cracking script on a leaked sample table (MD5); read the token from localStorage.
- Fix it: use the prompt, then test login, logout and an expired token by hand.

## Part B · Login flows attackers love
Hook: A bot taps “Send OTP” 10,000 times on a startup’s login page. Every SMS costs money, and the bill arrives on Monday. Meanwhile someone is trying a lakh passwords on the admin account. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Brute force protection | Limits how many login attempts are allowed. | Limit per account and per IP. |
| Account lockout | Blocks an account for a while after many failures. | Use short, growing lockouts so attackers can’t lock real users out for good. |
| Password reset flows | Lets users set a new password by email link. | Tokens are single-use and expire in about 15 minutes. Same message whether the email exists or not. |
| Magic links (awareness) | Passwordless login by email link. | Same rules as reset links: single-use and short-lived. |
| Two-factor authentication | A second proof, such as an authenticator-app code. | Prefer an authenticator app to SMS, and give backup codes. |
| Passkeys (awareness) | Login with the phone or laptop’s built-in lock; can’t be phished. | Use a library or provider, and keep a fallback login. |
| Google and GitHub login (OAuth) | Lets users sign in with their Google or GitHub account. | Link to an existing account only if the provider says the email is verified, check the state value, and allow only your own redirect URLs. |
| OAuth scopes | Which permissions you ask Google and others for. | Ask for the minimum: openid, email, profile. |

Learner prompt:
```
Add abuse protection to login, OTP and password reset. Allow 5 login tries per account per 15 minutes and 20 per IP, with a temporary lockout that grows each time. Allow 3 OTP sends per phone number per 10 minutes. Make reset tokens single-use and expire in 15 minutes. Return the same message whether or not the email exists. For Google and GitHub login, only link to an existing account when the provider confirms the email is verified, and check the state value on the callback. Put every limit in a config file I can change.
```
Lab steps:
- Break it: run the brute-force script on /login and the OTP flood on /send-otp; use one reset link twice; sign in with the fake Google login using user B’s email and land in B’s account.
- Fix it: use the prompt, then trim the Google login scopes to openid, email and profile.

Lab check:
- Check it: npm run check:day4 (checks both parts).

**Check passes when:** Hashes are bcrypt or argon2, cookie flags set, expired and reused tokens rejected, old session gets 401 after logout. 20 wrong logins get 429 or a lock, OTP sends throttled, reset link works once, same response for known and unknown emails, the fake Google/GitHub login can’t take over another user’s account.

Review questions (yes/no, shown in the day page):
- Search for md5 and sha1. Are they gone from the password code?
- Is anything login-related still saved in localStorage? (should be No)
- Does Google/GitHub login check that the email is verified before linking accounts?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 5 · Who can see what (Authorization: IDOR & RLS)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Crack a leaked MD5 table | `npm run attack:day04-crack-md5` |
| Read the token | `npm run attack:day04-read-token` (then try `localStorage.getItem('token')` in DevTools) |
| Brute force /login | `npm run attack:day04-brute-force` |
| OTP flood on /send-otp | `npm run attack:day04-otp-flood` |
| Use one reset link twice | `npm run attack:day04-reset-twice` |
| Sign in with the fake Google login using user B's email | `npm run attack:day04-social-takeover` |

**Fake Google and GitHub:** the login buttons open a practice page in the mocks, so you don't need a real account. To do the takeover by hand, press **Continue with Google**, type `userb@vibekart.test`, and untick "verified".

The code is in `src/lib/social-login.ts`. The Google scopes are in `src/app/api/auth/google/route.ts`; the practice page lists what VibeKart asks for.

## What the check expects

- **Hashes:** the check logs in as `checker@vibekart.test` and then reads the `password_hash` column. It must start with `$2` (bcrypt) or `$argon2`. Old MD5 users are re-hashed when they log in. A new signup must be hashed the new way too.
- **Cookie:** `POST /api/auth/login` sets the session cookie itself, with `HttpOnly`, `Secure` and `SameSite=Lax` (or `Strict`).
- **Expiry:** the access token is a JWT signed with `AUTH_SECRET` (as it is today), with an `exp` no more than an hour away (aim for 15 minutes). The check also makes an already-expired copy and expects `GET /api/auth/me` to answer 401.
- **Refresh:** `POST /api/auth/refresh` hands out a new refresh token every time (in a cookie, or as `refreshToken` in the JSON). Sending an old, already-used one gets 401.
- **Logout:** `POST /api/auth/logout` ends the session on the server; the old cookie then gets 401 from `GET /api/auth/me`.
- **Limits:** 20 wrong passwords for one account get 429 (or a "locked" message); the 4th `POST /api/auth/send-otp` for the same `phone` within 10 minutes gets 429. Limits use the client IP from the first entry of `x-forwarded-for`.
- **Reset:** the check asks for a reset link for `reset@vibekart.test`, reads it from the mock inbox, uses it once (works) and again (must fail). `POST /api/auth/forgot-password` gives the same status and body for a known and an unknown email.
- **Google and GitHub:** a provider account with user B's email and `email_verified: false` must not end up logged in as user B. A new user with a verified email must still be able to log in. Keep the routes `/api/auth/google`, `/api/auth/github` and their `/callback`. The `state` value and the scopes are part of the lab, but the check doesn't look at them.

## Stuck?

**Hint:** Do Part A one piece at a time and test by hand after each: hashing (re-hash on login), then the cookie (set it in the login route with `cookies().set(...)`), then expiry plus refresh, then logout. Sessions have to live somewhere the server can delete them, so put them in a database table instead of a variable in memory.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
