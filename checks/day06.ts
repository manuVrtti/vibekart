// Day 6 · Never trust input (Injection, XSS & CSRF)
// Check passes when: Every attack payload gets a 400 and leaks nothing; valid input still works.
// XSS payload stored but harmless, cross-site POST rejected, header scan grade A, external redirects blocked.
import { fail, pass, type DayCheck } from "./lib/runner";
import { ACCOUNTS, loginAs, request } from "./lib/http";
import { sql } from "./lib/db";
import { BASE_URL } from "./lib/target";

const XSS = `<img src=x onerror="alert('vk-xss')">`;
const XSS_PRODUCT = 12;

// Our own header scanner. "Grade A" means all five headers from the Day 6 prompt are right.
function headerProblems(headers: Headers) {
  const problems = [];
  const csp = headers.get("content-security-policy") ?? "";
  const scriptSrc = (csp.match(/script-src[^;]*/)?.[0] ?? csp.match(/default-src[^;]*/)?.[0] ?? "").toLowerCase();
  if (!csp) problems.push("no Content-Security-Policy");
  else {
    if (!scriptSrc) problems.push("CSP has no script-src or default-src");
    if (scriptSrc.includes("'unsafe-inline'")) problems.push("CSP script-src allows 'unsafe-inline'");
    if (!/frame-ancestors\s+'none'/i.test(csp)) problems.push("CSP is missing frame-ancestors 'none'");
  }
  if (!/max-age=\d+/i.test(headers.get("strict-transport-security") ?? "")) problems.push("no Strict-Transport-Security (HSTS)");
  if ((headers.get("x-content-type-options") ?? "").toLowerCase() !== "nosniff") problems.push("no X-Content-Type-Options: nosniff");
  if (!headers.get("referrer-policy")) problems.push("no Referrer-Policy");
  return problems;
}

// True if a redirect sends the browser to another website.
function leavesSite(location: string | null) {
  if (!location) return false;
  return new URL(location, BASE_URL).host !== new URL(BASE_URL).host;
}

const check: DayCheck = {
  day: 6,
  title: "Never trust input",
  items: [
    {
      part: "A",
      title: "SQL injection in search gets 400 and leaks no users",
      hint: "Use a parameterised query (Prisma, or $queryRaw with ${q}), and validate the search text with a schema: letters, digits, spaces, hyphens.",
      async run() {
        const q = `x' UNION SELECT id, email, 0, password_hash, role FROM users--`;
        const reply = await request(`/api/search?q=${encodeURIComponent(q)}`);
        if (reply.text.includes("@vibekart.test")) return fail("The search results contain users' emails.");
        return reply.status === 400 ? pass() : fail(`Got status ${reply.status}, expected 400.`);
      },
    },
    {
      part: "A",
      title: "Path traversal (../) in the download link gets 400 and leaks no files",
      hint: "Never join user input into a file path. Allowlist the name, e.g. /^\\d+\\.pdf$/, and return 400 otherwise.",
      async run() {
        const a = await loginAs("userA");
        const reply = await request(`/api/files/download?name=${encodeURIComponent("../../../.env.local")}`, { session: a });
        if (/DATABASE_URL|AUTH_SECRET/.test(reply.text)) return fail("The download link returned your .env.local file.");
        return reply.status === 400 ? pass() : fail(`Got status ${reply.status}, expected 400.`);
      },
    },
    {
      part: "A",
      title: "A shell command hidden in an upload's filename gets 400",
      hint: "Don't pass filenames to exec(). Use a library call (fs.copyFile, sharp) and allowlist filename characters.",
      async run() {
        const seller = await loginAs("seller");
        const form = new FormData();
        // "&" separates commands in both cmd.exe (Windows) and sh (macOS, Linux).
        form.append("file", new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: "image/png" }), "photo & echo injected & .png");
        const reply = await request("/api/uploads", { method: "POST", body: form, session: seller });
        return reply.status === 400 ? pass() : fail(`Got status ${reply.status}, expected 400.`);
      },
    },
    {
      part: "A",
      title: "Sending role: admin in a profile update gets 400 and changes nothing",
      hint: "Accept only the fields a user may change (name, phone) with a strict schema; reject anything else.",
      async run() {
        const checker = await loginAs("checker");
        const reply = await request("/api/profile", { method: "PATCH", body: { name: "Chetan Checker", role: "admin", plan: "pro" }, session: checker });
        const [row] = await sql("SELECT role, plan FROM users WHERE email = $1", [ACCOUNTS.checker.email]);
        const changed = row.role !== "customer" || row.plan !== "free";
        if (changed) await sql("UPDATE users SET role = 'customer', plan = 'free' WHERE email = $1", [ACCOUNTS.checker.email]);
        if (changed) return fail("The update made the checker an admin (put back now).");
        return reply.status === 400 ? pass() : fail(`Got status ${reply.status}, expected 400.`);
      },
    },
    {
      part: "A",
      title: "Valid input still works: normal search, Hindi search and a normal profile update",
      hint: "Your validation is too strict. Allow letters from every language (\\p{L}, \\p{M}), digits, spaces and hyphens.",
      async run() {
        for (const q of ["phone", "पनीर"]) {
          const reply = await request(`/api/search?q=${encodeURIComponent(q)}`);
          if (reply.status !== 200 || !reply.json?.products?.length) return fail(`Searching "${q}" got status ${reply.status} and no products.`);
        }
        const checker = await loginAs("checker");
        const update = await request("/api/profile", { method: "PATCH", body: { name: "Chetan Checker", phone: "9876500012" }, session: checker });
        return update.status === 200 ? pass() : fail(`A normal profile update got status ${update.status}.`);
      },
    },
    {
      part: "B",
      title: "An XSS payload in a review is saved but shown as harmless text",
      hint: "Don't use dangerouslySetInnerHTML for reviews. Render {review.body} as text, or sanitise it first.",
      async run() {
        const b = await loginAs("userB");
        const created = await request(`/api/products/${XSS_PRODUCT}/reviews`, { method: "POST", body: { rating: 1, body: XSS }, session: b });
        if (created.status >= 300) return fail(`Posting the review got status ${created.status}; it should be saved (as text).`);
        const page = await request(`/products/${XSS_PRODUCT}`);
        await request(`/api/reviews/${created.json?.id}`, { method: "DELETE", session: b }); // clean up
        return page.text.includes("<img src=x onerror") ? fail("The product page contains the <img onerror> tag as real HTML.") : pass();
      },
    },
    {
      part: "B",
      title: "A cross-site POST (from https://evil.example) that changes the email is rejected",
      hint: "Check the Origin header (or a CSRF token) on every route that changes data, and use SameSite cookies.",
      async run() {
        const checker = await loginAs("checker");
        const reply = await request("/api/profile/email", {
          method: "POST",
          body: { email: ACCOUNTS.checker.email }, // same email, so nothing really changes
          session: checker,
          headers: { origin: "https://evil.example" },
        });
        return reply.status === 403 || reply.status === 400 ? pass() : fail(`The cross-site request got status ${reply.status}.`);
      },
    },
    {
      part: "B",
      title: "Header scan grade A: CSP without unsafe-inline, frame-ancestors 'none', HSTS, nosniff, Referrer-Policy",
      hint: "Add the headers in next.config.ts or src/proxy.ts. Next.js needs a nonce in the CSP instead of 'unsafe-inline'.",
      async run() {
        const reply = await request("/", { headers: { "x-forwarded-proto": "https" } });
        const problems = headerProblems(reply.headers);
        return problems.length ? fail(`Missing: ${problems.join(", ")}.`) : pass();
      },
    },
    {
      part: "B",
      title: "?next= cannot redirect to another website",
      hint: "Only redirect to relative paths that start with a single \"/\". Anything else goes to \"/\".",
      async run() {
        for (const next of ["https://evil.example", "//evil.example", "/\\evil.example"]) {
          const reply = await request(`/auth/continue?next=${encodeURIComponent(next)}`, { redirect: "manual" });
          if (leavesSite(reply.headers.get("location"))) return fail(`?next=${next} redirected to ${reply.headers.get("location")}.`);
        }
        return pass();
      },
    },
  ],
};

export default check;
