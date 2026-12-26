# Day 8 · Secrets, uploads and packages (Encryption & supply-chain security)

_Module 3 · Data & Secrets (Days 7–11)_

Check command: `npm run check:day8` (covers Part A and Part B)

You can do Part A and Part B in two sittings. After Part A, the Part B items are still red. That is expected.

_Data on the wire and on disk, rotating secrets, and the files, URLs and packages that come from outside._

## Part A · Secrets and encryption
Hook: February 2020: Microsoft Teams went down for hours because an authentication certificate expired.

| Topic | What it does | Take care of |
|---|---|---|
| HTTPS / TLS and SSL renewal | Encrypts traffic; certificates prove who you are and must be renewed. | Use auto-renewal and an expiry alert. |
| Encryption in transit | Data is encrypted while it moves between browser, server and database. | Force HTTPS with HSTS, and use TLS for database connections. |
| Encryption at rest | Data is encrypted on disk. | Field-encrypt very sensitive values (PAN, Aadhaar) and keep the key somewhere else. |
| Secret rotation | Changing keys on a schedule or after a leak. | Allow two valid keys during the switch so nothing goes down. |
| Audit logs | A record of who did what, and when. | Log admin actions. Never log secrets. |

Learner prompt:
```
Make this app redirect all HTTP to HTTPS and send an HSTS header. Encrypt the PAN column at field level with a key from an environment variable, and migrate the existing rows. Add an audit_log table that records actor, action, target, time and IP for every admin action. Write a short runbook for rotating the database password without downtime.

First list every column that contains a PAN, including GSTIN.
Never print the key.
Show me the diff file by file.

To match our app:
- Redirect only when the x-forwarded-proto header says http, and never on localhost. Do this in development mode too.
- An admin refund must add one row to audit_log.
```
Lab steps:
- Break it: load VibeKart over plain HTTP; read PAN numbers in a sample dump; rotate the database password the naive way and watch requests fail.
- Fix it: use the prompt, then follow your own runbook once.

## Part B · Uploads, packages and bots
Hook: 2025 research (USENIX Security): code-writing AI models recommended packages that don’t exist in about one in five cases. Attackers can publish malware under exactly those names.

| Topic | What it does | Take care of |
|---|---|---|
| Hallucinated packages (slopsquatting) | AI suggests packages that don’t exist; attackers register the names. | Before installing, check the package exists, is widely used and is maintained. |
| Dependency vulnerabilities and updates | Known security holes in packages you use. | Run npm audit and turn on Dependabot. |
| File upload security and upload limits | Controls file size, type and where files are stored. | Check type by content, cap size, keep buckets private, re-encode images. |
| SSRF | Your server is tricked into fetching internal URLs. | Block private and metadata IP addresses on fetch-by-URL features. |
| Bot and spam protection | Stops scripted signups and spam. | Add a CAPTCHA such as Turnstile on signup, plus rate limits. |
| Penetration testing (awareness) | Testing your app the way an attacker would. | Only on apps you own. Start with an automated scan such as OWASP ZAP. |

Learner prompt:
```
Check every package in package.json: does it exist on the npm registry, how many weekly downloads does it have, when was it last updated, and does it have known vulnerabilities? Flag anything suspicious and don’t install anything new. Then add upload limits: 5 MB max, images only (checked by file content), re-encode images, private storage. Block private and internal IP addresses in the fetch-by-URL feature.

Show me the diff file by file.

To match our app:
- Answer 413 for a file over 5 MB before you read all of it. Reject SVG files. Don't follow redirects when you fetch a link.
```

Turnstile is not in this prompt. Its prompt is in [PROMPTS.md](../../PROMPTS.md).

Lab steps:
- Break it: upload a 200 MB file and an SVG with a script; point fetch-by-URL at an internal address; find the planted fake package; run the bot script.
- Fix it: use the prompt, add Turnstile to signup, run an OWASP ZAP baseline scan on your own app.

Lab check:
- Check it: npm run check:day8 (checks both parts).

**Check passes when:** HTTP redirects to HTTPS with HSTS, PAN is not plain text, an admin refund writes an audit row. Oversize upload gets 413, SVG rejected, internal fetch blocked, no high or critical audit findings, every package exists.

Review questions (yes/no, shown in the day page):
- Is the PAN stored as plain text anywhere? (should be No)
- Did the AI install any new package? (should be No)
- Is the upload limit 5 MB, with files kept in a private bucket?
- Then ask your AI: “Explain this change to me like I’m new: what changed, why, and what could break.”

Tomorrow: Day 9 · Fast queries (Indexing & query performance)

**More prompts for this day** are in [PROMPTS.md](../../PROMPTS.md).

---

## Break-it scripts

| Lab step | Command |
|---|---|
| Load VibeKart over plain HTTP | `npm run attack:day08-plain-http` |
| Read PAN numbers in a sample dump | `npm run attack:day08-pan-dump` |
| Rotate the database password the naive way | `npm run attack:day08-naive-rotation` (a simulation; it never changes your password) |
| Upload a 200 MB file | `npm run attack:day08-big-upload` |
| Upload an SVG with a script | `npm run attack:day08-svg-upload` |
| Point fetch-by-URL at an internal address | `npm run attack:day08-ssrf` |
| Find the planted fake package | `npm run attack:day08-fake-package` |
| Run the bot script | `npm run attack:day08-bot-signups` |

**Turnstile:** use Cloudflare's official test keys while developing (site key `1x00000000000000000000AA`, secret key `1x0000000000000000000000000000000AA`); they always pass. Only check the token when `TURNSTILE_SECRET_KEY` is set, so the checks and your laptop keep working. The checks send the dummy token `XXXX.DUMMY.TOKEN.XXXX` as `turnstileToken` in the signup body and in the `cf-turnstile-response` header.

**OWASP ZAP** is a separate download and part of the lab only; the check doesn't need it. Scan only your own app.

## What the check expects

- **HTTPS:** a request with `x-forwarded-proto: http` (that's how Vercel tells the app the visitor used plain HTTP) and the host `www.vibekart.example` gets a redirect (308) to `https://...`; an HTTPS request gets `Strict-Transport-Security`. Skip the redirect for `localhost`: your laptop has no HTTPS, and `npm run dev` marks every request as `http`.
- **PAN:** no value in any `sellers` column whose name contains `pan` looks like a PAN (`ABCDE1234F`). Keep the encryption key in an environment variable (for example `PAN_ENCRYPTION_KEY`), never in the code or the database. **The check looks only at `pan` columns, but a GSTIN contains the whole PAN** (`27`**`ABCDE1234F`**`1Z5`), so encrypt `gstin` too.
- **Audit log:** a table whose name contains `audit` with columns for actor, action, target, IP and time. The check places and pays a small order, refunds it as the admin, and expects one more row.
- **Uploads:** a 6 MB image gets **413**; an SVG with a script gets a 4xx.
- **Fetch-by-URL:** `POST /api/uploads/from-url` with `127.0.0.1`, `localhost`, `[::1]` and `169.254.169.254` addresses gets a 4xx straight away and never shows what the internal server said.
- **Packages:** `npm audit --omit=dev` has no high or critical findings, and every package in `package.json` is a real package from the npm registry (not `file:`, `git:` or a link).

## Stuck?

**Hint:** For SSRF, look up the hostname first (`dns.lookup` with `all: true`), refuse loopback, private (10.x, 172.16–31.x, 192.168.x), link-local (169.254.x) and IPv6 loopback/private addresses, and fetch with `redirect: "manual"`. For uploads, check the first bytes of the file (PNG starts with `89 50 4E 47`, JPEG with `FF D8 FF`, WebP with `RIFF....WEBP`), not the filename.

**Still stuck?** A fix walkthrough video for this day is available in the course app.
