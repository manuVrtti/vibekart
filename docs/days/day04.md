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

To match our app:
- Keep the access token a JWT signed with AUTH_SECRET, and set the cookie in POST /api/auth/login.
- Set Secure on the cookie on my laptop too, not only in production. Chrome allows it on localhost.
- POST /api/auth/refresh gives a new refresh token every time and answers 401 for a used one.
- After logout, GET /api/auth/me answers 401 for the old session, so keep sessions in a database table.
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

To match our app:
- Answer 429 when a limit is reached. Read the visitor's IP from the first entry of x-forwarded-for.
- Keep the routes /api/auth/google and /api/auth/github and their /callback.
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

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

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

## Optional bonus: connect real Google login

About 30 minutes. It's free, and it doesn't count toward your score. Finish Day 4 first, with **10 of 10**.

### Learn

- **The practice page and real Google work the same way.** Your app sends the user to Google. Google sends the user back with a one-time code. Your server swaps that code for the user's details.
- **The client ID is public. The client secret is not.** Only your server may read the secret.
- **The redirect URL is the address Google sends users back to.** It must match exactly, even the last slash.
- **`sub` is Google's permanent ID for a user.** Emails can change, so save `sub` and use it to find the user next time.

### Set up Google

1. Open [console.cloud.google.com](https://console.cloud.google.com) and make a project called `vibekart`.
2. Go to **Google Auth Platform** and click **Get started**. Enter the app name and your email, and choose **External** as the audience.
3. Open **Clients → Create client** and choose **Web application**.
4. Under **Authorized redirect URIs**, add this exact address, then click **Create**:

```
http://localhost:3000/api/auth/google/callback
```

5. Copy the client ID and the client secret straight away. Google shows the full secret **only once**. If you lose it, add a new secret and switch off the old one.
6. Add these lines to `.env.local`. `GOOGLE_CLIENT_ID` is already there, so fill it in:

```
GOOGLE_LOGIN_MODE=real
GOOGLE_CLIENT_ID=<your client ID>
GOOGLE_CLIENT_SECRET=<your client secret>
```

### Prompt

Copy "Optional bonus: connect real Google login" from [PROMPTS.md](../../PROMPTS.md).

### Your task

1. Read the diff. Is the client secret used in any browser code? *(NO)* Are the scopes only `openid`, `email` and `profile`? *(YES)*
2. Run `npm run db:migrate` and restart `npm run dev`.
3. Click **Continue with Google** and log in with your own Google account. Log out, then log in again. You should reach the same VibeKart account.
4. Start again, but press **Cancel** on Google's page. You should see a friendly message.
5. Test `state`. Open `/api/auth/google/callback?code=test&state=wrong` in your browser. Your app must refuse it.
6. Set `GOOGLE_LOGIN_MODE=practice`, restart, and run `npm run check:day4`. It must still show **10 of 10**. The check uses the fake Google, so keep `practice` on while you do the course labs.
7. **On your live site:** run the migration on your live database first. Add `https://<your-app>.vercel.app/api/auth/google/callback` as a second redirect URL. In Vercel, add the three settings and set `APP_URL` to your live address. Then deploy and test.

While your Google app is in **Testing**, anyone can use a login that asks only for these three basic scopes. Before a real launch, click **Publish app** on the **Audience** page. If you want your own logo on Google's page, Google may ask you to verify the app first.

| Problem | Fix |
|---|---|
| `redirect_uri_mismatch` | The address isn't exactly the same. Check `http` or `https`, the port and the last slash. A new address can take from 5 minutes to a few hours to work. |
| `invalid_client` | The client ID or secret is wrong. Check for spaces, then restart the app. |
| `invalid_grant` | The code was already used or is too old. Start the login again. |
| You always land back on the login page | The `state` cookie may be `SameSite=Strict`. It must be `Lax`, or the browser won't send it when Google returns the user. |

**Safety checklist for any Google login**

- [ ] The client secret is only on the server and never in Git.
- [ ] Only the scopes you need.
- [ ] `state` is checked and used once.
- [ ] `email_verified` is checked.
- [ ] Users are found by `sub`, not by email.
- [ ] Redirect URLs are only your own addresses.

## Stuck?

**Hint:** Do Part A one piece at a time and test by hand after each: hashing (re-hash on login), then the cookie (set it in the login route with `cookies().set(...)`), then expiry plus refresh, then logout. Sessions have to live somewhere the server can delete them, so put them in a database table instead of a variable in memory.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
