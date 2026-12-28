# Day 6 · Never trust input (Injection, XSS & CSRF)

_Module 2 · Security (Days 4–6)_

Check command: `npm run check:day6` (covers Part A and Part B)

You can do Part A and Part B in two sittings. After Part A, the Part B items are still red. That is expected.

_Everything a user sends is hostile until the server checks it, on the server and in the browser._

## Part A · Never trust input
Hook: Someone types ’ OR ‘1’=‘1 into a shop’s search box, and the product list becomes the users table. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| Input validation | Checks the shape, type and size of everything sent in. | Validate with a schema library (such as Zod) on the server. |
| Data validation on the server | Browser checks are for convenience; server checks are for safety. | Anyone can skip your frontend and call the API directly. |
| SQL injection | User text gets run as part of a database query. | Always use parameterised queries or the ORM. Never build SQL with strings. |
| Command injection | User text gets run as a shell command. | Use a library call, not exec() with user input. |
| Path traversal | ../ in a filename reads files it shouldn’t. | Allowlist filenames. Never join user input into a file path. |
| Mass assignment | Extra fields such as role: admin slip into an update. | Allowlist the fields a user is allowed to change. |

Learner prompt:
```
Find every place this app takes user input: body, query, params, headers and files. Add a server-side schema for each one with types, lengths and allowed values. Replace any SQL built from strings with parameterised queries, any shell call that uses user input with a library call, and any user-controlled file path with an allowlist. On updates, accept only the fields I list. Show me each change.

The only fields a user may update in their profile are name and phone.

To match our app:
- Answer 400 for anything that doesn't fit. Don't quietly clean it or ignore it.
- This includes SQL text in the search box, and an uploaded file whose name has characters other than letters, numbers, spaces, dots, dashes, underscores and brackets.
- Still allow letters from every language, such as Hindi.
```
Lab steps:
- Break it: SQL injection in search, ../ in the download link, a ; in the image filename, role: admin in the profile update.
- Fix it: use the prompt, then confirm normal search and profile updates still work.

## Part B · Attacks through the browser
Hook: A product review says “Great phone!” and hides a script. Everyone who opens the page sends their session to a stranger. (Illustrative.)

| Topic | What it does | Take care of |
|---|---|---|
| XSS | An attacker’s script runs in other users’ browsers. | Never render user HTML raw (dangerouslySetInnerHTML, v-html). Sanitise rich text. |
| Content Security Policy | A header that says which scripts are allowed to run. | Avoid unsafe-inline. Start in report-only mode. |
| CSRF | Another site makes the user’s browser send requests to yours. | SameSite cookies plus CSRF tokens on anything that changes data. |
| CORS | Which other websites may call your API from a browser. | Never * with credentials. Use an allowlist. |
| Clickjacking (awareness) | Your page is loaded in an invisible frame to trick clicks. | Send frame-ancestors ‘none’. |
| Security headers | A set of browser protections your server sends. | Check with a header scanner and aim for grade A. |
| Open redirects | ?next= sends users to an attacker’s site. | Only redirect to your own paths. |

Learner prompt:
```
Harden this app against browser attacks. Make sure no user content is rendered as raw HTML; sanitise where rich text is needed. Add security headers: a Content-Security-Policy without unsafe-inline, frame-ancestors ‘none’, HSTS, X-Content-Type-Options and Referrer-Policy. Restrict CORS to <my domains>. Add CSRF protection to every route that changes data, and make ?next= accept only relative paths.

Make every page render fresh on each visit, so the CSP nonce also works in the production build.
Show me the diff file by file.

To match our app:
- Compare the Origin header with our own address on every request that changes data, and answer 403 for other sites.
- Send all the security headers on my laptop too, not only in production.
```

Replace `<my domains>` with `http://localhost:3000` and your Vercel URL.

Lab steps:
- Break it: stored XSS in reviews, a page that changes the user’s email cross-site, VibeKart inside an iframe, ?next= to an outside site.
- Fix it: use the prompt, then run a header scan.

Lab check:
- Check it: npm run check:day6 (checks both parts).

**Check passes when:** Every attack payload gets a 400 and leaks nothing; valid input still works. XSS payload stored but harmless, cross-site POST rejected, header scan grade A, external redirects blocked.

Review questions (yes/no, shown in the day page):
- Is any SQL built by joining strings together? (should be No)
- Is user content shown with dangerouslySetInnerHTML or v-html? (should be No)
- Do routes that change data now check a CSRF token?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 7 · Design your data (Schema design & migrations)

---

## Break-it scripts

| Lab step | Command |
|---|---|
| SQL injection in search | `npm run attack:day06-sqli` |
| `../` in the download link | `npm run attack:day06-path-traversal` |
| A `;` in the image filename | `npm run attack:day06-command-injection` |
| `role: admin` in the profile update | `npm run attack:day06-mass-assignment` |
| Stored XSS in reviews | `npm run attack:day06-stored-xss` (clean up with `-- --clean`) |
| A page that changes your email cross-site | `npm run attack:day06-csrf-page` (restore with `-- --restore`) |
| VibeKart inside an iframe | `npm run attack:day06-iframe-page` |
| `?next=` to an outside site | `npm run attack:day06-open-redirect` |

The command-injection script uses `&` instead of `;`: `&` separates commands on Windows (`cmd.exe`) as well as macOS and Linux, so the same filename works everywhere. The attacker pages run on `http://localhost:4100`, which browsers treat as the same *site* as `localhost:3000`, so your cookie is sent along. That's why SameSite alone doesn't stop it here.

## What the check expects

- **Attack payloads get 400 and leak nothing:** `GET /api/search?q=` with SQL in it, `GET /api/files/download?name=../../../.env.local`, an upload whose filename contains `&`, and `PATCH /api/profile` with `role: "admin"`. Search needs a schema too, so SQL text gets a 400 instead of an empty result.
- **Valid input still works:** searching `phone` and `पनीर` finds products, and `PATCH /api/profile` with `name` and `phone` gets 200. Allow letters from every language in search (`\p{L}` and `\p{M}` in a regular expression with the `u` flag).
- **XSS:** a review with an `<img onerror>` payload is saved (2xx), and the product page shows it as text.
- **CSRF:** `POST /api/profile/email` with `Origin: https://evil.example` gets 403. The checks send `Origin: <your app>` on every request; if you use CSRF tokens instead, put the token in a cookie called `vk_csrf` and expect it back in the `x-csrf-token` header, which the checks echo.
- **Headers (our "grade A"):** on `/`: `Content-Security-Policy` whose `script-src` has no `'unsafe-inline'` and with `frame-ancestors 'none'`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff` and `Referrer-Policy`. Next.js needs a nonce for its own scripts: see "Content Security Policy" in the Next.js docs.
- **Redirects:** `/auth/continue?next=https://evil.example`, `?next=//evil.example` and `?next=/\evil.example` must not send the browser to another website.

## Test login on a live build too

Everything can work in `npm run dev` while login is broken on Vercel. Your CSP gives each page a fresh nonce, but a production build makes some pages in advance. Those pages have no nonce, so the browser blocks their scripts. The login button does nothing, or the password shows up in the address bar.

The fix is to make pages render on every visit, for example with `await connection()` (from `next/server`) in `src/app/layout.tsx`. Then stop `npm run dev` and test a live build:

```
npm run build
npm start
```

Log in, add something to the cart and post a review. Then stop it and start `npm run dev` again.

## Stuck?

**Hint:** One rule fixes most of Part A: validate every input with a Zod schema, and reject (400) anything that doesn't fit before it reaches the database, the disk or a shell. For Part B, a single `src/proxy.ts` can add the security headers (with a fresh nonce per request) and reject requests whose `Origin` isn't your own site.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
