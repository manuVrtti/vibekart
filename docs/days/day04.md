# Day 4 · Logins attackers love (Authentication & login security)

_Module 2 · Security (Days 4–7)_

Check command: `npm run check:day4` (covers Part A and Part B)

_Storing passwords and sessions safely, then defending the login, OTP and reset flows attackers hit first._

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
| Magic links | Passwordless login by email link. | Same rules as reset links: single-use and short-lived. |
| Two-factor authentication | A second proof, such as an authenticator-app code. | Prefer an authenticator app to SMS, and give backup codes. |
| Passkeys (awareness) | Login with the phone or laptop’s built-in lock; can’t be phished. | Use a library or provider, and keep a fallback login. |
| Single sign-on (SSO) (awareness) | Log in with Google or a company account. | Verify the token on the server and check the email is verified. |
| OAuth scopes | Which permissions you ask Google and others for. | Ask for the minimum: openid, email, profile. |

Learner prompt:
```
Add abuse protection to login, OTP and password reset. Allow 5 login tries per account per 15 minutes and 20 per IP, with a temporary lockout that grows each time. Allow 3 OTP sends per phone number per 10 minutes. Make reset tokens single-use and expire in 15 minutes. Return the same message whether or not the email exists. Put every limit in a config file I can change.
```
Lab steps:
- Break it: run the brute-force script on /login and the OTP flood on /send-otp; use one reset link twice.
- Fix it: use the prompt, then trim the Google login scopes to openid, email and profile.

Lab check:
- Check it: npm run check:day4 (checks both parts).

**Check passes when:** Hashes are bcrypt or argon2, cookie flags set, expired and reused tokens rejected, old session gets 401 after logout. 20 wrong logins get 429 or a lock, OTP sends throttled, reset link works once, same response for known and unknown emails.

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Crack a leaked MD5 table | `npm run attack:day04-crack-md5` |
| Read the token | `npm run attack:day04-read-token` (then try `localStorage.getItem('token')` in DevTools) |
| Brute force /login | `npm run attack:day04-brute-force` |
| OTP flood on /send-otp | `npm run attack:day04-otp-flood` |
| Use one reset link twice | `npm run attack:day04-reset-twice` |

The Google scopes are in `src/app/api/auth/google/route.ts`: open `/api/auth/google` and read the `scope=` part of the URL. You don't need a Google account for this.

## What the check expects

- **Hashes:** the check logs in as `checker@vibekart.test` and then reads the `password_hash` column. It must start with `$2` (bcrypt) or `$argon2`. Old MD5 users are re-hashed when they log in. A new signup must be hashed the new way too.
- **Cookie:** `POST /api/auth/login` sets the session cookie itself, with `HttpOnly`, `Secure` and `SameSite=Lax` (or `Strict`).
- **Expiry:** the access token is a JWT signed with `AUTH_SECRET` (as it is today), with an `exp` no more than an hour away (aim for 15 minutes). The check also makes an already-expired copy and expects `GET /api/auth/me` to answer 401.
- **Refresh:** `POST /api/auth/refresh` hands out a new refresh token every time (in a cookie, or as `refreshToken` in the JSON). Sending an old, already-used one gets 401.
- **Logout:** `POST /api/auth/logout` ends the session on the server; the old cookie then gets 401 from `GET /api/auth/me`.
- **Limits:** 20 wrong passwords for one account get 429 (or a "locked" message); the 4th `POST /api/auth/send-otp` for the same `phone` within 10 minutes gets 429. Limits use the client IP from the first entry of `x-forwarded-for`.
- **Reset:** the check asks for a reset link for `reset@vibekart.test`, reads it from the mock inbox, uses it once (works) and again (must fail). `POST /api/auth/forgot-password` gives the same status and body for a known and an unknown email.

## Stuck?

**Hint:** Do Part A one piece at a time and test by hand after each: hashing (re-hash on login), then the cookie (set it in the login route with `cookies().set(...)`), then expiry plus refresh, then logout. Sessions have to live somewhere the server can delete them, so put them in a database table instead of a variable in memory.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
