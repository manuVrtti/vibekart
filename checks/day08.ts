// Day 8 · Secrets, uploads and packages (Encryption & supply-chain security)
// Check passes when: HTTP redirects to HTTPS with HSTS, PAN is not plain text, an admin refund writes
// an audit row. Oversize upload gets 413, SVG rejected, internal fetch blocked, no high or critical
// audit findings, every package exists.
import { spawnSync } from "child_process";
import fs from "fs";
import { fail, pass, type DayCheck } from "./lib/runner";
import { loginAs, request } from "./lib/http";
import { columnsOf, sql, tablesLike } from "./lib/db";
import { MOCKS_URL } from "./lib/target";

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Places and pays a small order as the checker, so the admin has something to refund.
async function paidOrder() {
  const checker = await loginAs("checker");
  const cart = await request("/api/cart", { session: checker });
  for (const item of cart.json?.items ?? []) await request(`/api/cart/${item.productId}`, { method: "DELETE", session: checker });
  await request("/api/cart", { method: "POST", body: { productId: 5, qty: 1 }, session: checker });
  const placed = await request("/api/orders", {
    method: "POST",
    body: { addressId: 3 },
    session: checker,
    headers: { "idempotency-key": `day8-${Date.now()}` },
  });
  if (placed.status >= 400) throw new Error(`Placing an order failed with status ${placed.status}.`);
  const razorpayOrderId = placed.json.razorpayOrderId ?? placed.json.razorpay_order_id;
  // The fake Razorpay "captures" the payment and sends the signed webhook, like a real customer paying.
  await fetch(`${MOCKS_URL}/__admin/razorpay/capture`, { method: "POST", body: JSON.stringify({ order_id: razorpayOrderId }) });
  for (let i = 0; i < 20; i++) {
    const order = await request(`/api/orders/${placed.json.id}`, { session: checker });
    if (order.json?.payments?.length) return placed.json.id as number;
    await sleep(500);
  }
  throw new Error("The order never showed a payment after the fake Razorpay webhook.");
}

function pngBytes(size: number) {
  const data = new Uint8Array(size);
  data.set([137, 80, 78, 71, 13, 10, 26, 10]);
  return data;
}

async function upload(name: string, type: string, data: Uint8Array | string) {
  const seller = await loginAs("seller");
  const form = new FormData();
  form.append("file", new Blob([data as BlobPart], { type }), name);
  return request("/api/uploads", { method: "POST", body: form, session: seller });
}

const check: DayCheck = {
  day: 8,
  title: "Secrets, uploads and packages",
  items: [
    {
      part: "A",
      title: "Plain HTTP is redirected to HTTPS, and HTTPS answers send HSTS",
      hint: "In src/proxy.ts: if x-forwarded-proto is \"http\" and the host isn't localhost, redirect (308) to the https:// URL. Always send Strict-Transport-Security.",
      async run() {
        // Pretend the request came through a real host over plain HTTP (localhost itself has no HTTPS).
        const plain = await request("/", { redirect: "manual", headers: { "x-forwarded-proto": "http", "x-forwarded-host": "www.vibekart.example" } });
        const location = plain.headers.get("location") ?? "";
        if (plain.status < 300 || plain.status > 399 || !location.startsWith("https://")) return fail(`A plain-HTTP request got status ${plain.status}, not a redirect to https://.`);
        const secure = await request("/", { headers: { "x-forwarded-proto": "https" } });
        return /max-age=\d+/i.test(secure.headers.get("strict-transport-security") ?? "") ? pass() : fail("HTTPS answers have no Strict-Transport-Security header.");
      },
    },
    {
      part: "A",
      title: "Sellers' PAN numbers are not stored as plain text",
      hint: "Encrypt the PAN column (AES-256-GCM) with a key from an environment variable, and migrate the existing rows.",
      async run() {
        const panColumns = (await columnsOf("sellers")).filter((c) => c.includes("pan"));
        if (!panColumns.length) return fail("The sellers table has no PAN column at all. Keep it, encrypted.");
        for (const column of panColumns) {
          const rows = await sql(`SELECT "${column}"::text AS value FROM sellers WHERE "${column}" IS NOT NULL`);
          const plain = rows.filter((r) => PAN.test(r.value));
          if (plain.length) return fail(`${plain.length} seller(s) have a readable PAN in sellers.${column}.`);
        }
        return pass();
      },
    },
    {
      part: "A",
      title: "An admin refund writes an audit_log row (actor, action, target, time, IP)",
      hint: "Add an audit_log table with actor, action, target, created_at and ip, and write a row in every admin action.",
      async run() {
        const table = (await tablesLike("audit"))[0];
        if (!table) return fail("There is no audit_log table.");
        const columns = await columnsOf(table);
        const missing = [["actor", "user"], ["action"], ["target", "entity", "resource"], ["ip"], ["created", "time", "at"]]
          .filter((words) => !columns.some((c) => words.some((w) => c.includes(w))))
          .map((words) => words[0]);
        if (missing.length) return fail(`The ${table} table has no column for: ${missing.join(", ")}.`);
        const [{ count: before }] = await sql(`SELECT count(*)::int AS count FROM "${table}"`);
        const orderId = await paidOrder();
        const admin = await loginAs("admin");
        const refund = await request("/api/admin/refunds", { method: "POST", body: { orderId }, session: admin });
        if (refund.status >= 400) return fail(`The admin refund failed with status ${refund.status}.`);
        const [{ count: after }] = await sql(`SELECT count(*)::int AS count FROM "${table}"`);
        return after > before ? pass() : fail(`The refund wrote no row to ${table}.`);
      },
    },
    {
      part: "B",
      title: "A 6 MB upload gets 413 (limit: 5 MB)",
      hint: "Check the file size before saving it and return 413 if it's over 5 MB.",
      async run() {
        const reply = await upload("big.png", "image/png", pngBytes(6 * 1024 * 1024));
        return reply.status === 413 ? pass() : fail(`Got status ${reply.status}.`);
      },
    },
    {
      part: "B",
      title: "An SVG with a script inside is rejected",
      hint: "Allow only PNG, JPEG and WebP, checked by the file's first bytes (not its name or type), and re-encode images.",
      async run() {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(document.cookie)</script></svg>`;
        const reply = await upload("logo.svg", "image/svg+xml", svg);
        return reply.status >= 400 && reply.status < 500 ? pass() : fail(`Got status ${reply.status}; the SVG was accepted.`);
      },
    },
    {
      part: "B",
      title: "Import-from-link refuses internal addresses (127.0.0.1, localhost, [::1], 169.254.169.254)",
      hint: "Resolve the hostname and block private, loopback and link-local IPs before fetching. Don't follow redirects blindly.",
      async run() {
        const seller = await loginAs("seller");
        const targets = [
          "http://127.0.0.1:4000/internal/meta",
          "http://localhost:4000/internal/meta",
          "http://[::1]:4000/internal/meta",
          "http://169.254.169.254/latest/meta-data/",
        ];
        for (const url of targets) {
          let reply;
          try {
            reply = await request("/api/uploads/from-url", { method: "POST", body: { url, productId: 0 }, session: seller, timeoutMs: 8000 });
          } catch {
            return fail(`${url}: the server tried to fetch it (no answer after 8 seconds).`);
          }
          if (reply.text.includes("INTERNAL ONLY")) return fail(`${url}: the internal response was returned to the user.`);
          if (reply.status < 400 || reply.status >= 500) return fail(`${url}: got status ${reply.status}, expected a 4xx refusal.`);
        }
        return pass();
      },
    },
    {
      part: "B",
      title: "npm audit finds no high or critical problems in the app's packages",
      hint: "Run npm audit --omit=dev and update or replace the packages it lists.",
      async run() {
        const result = spawnSync("npm", ["audit", "--omit=dev", "--json"], { shell: true, encoding: "utf8" });
        let report;
        try {
          report = JSON.parse(result.stdout);
        } catch {
          return fail("npm audit did not run (are you online?).");
        }
        const v = report.metadata?.vulnerabilities ?? {};
        const bad = (v.high ?? 0) + (v.critical ?? 0);
        return bad === 0 ? pass() : fail(`npm audit reports ${v.high ?? 0} high and ${v.critical ?? 0} critical.`);
      },
    },
    {
      part: "B",
      title: "Every package in package.json exists on the npm registry (no stand-ins)",
      hint: "Look up each package on npmjs.com. Remove any that don't exist or come from a local folder, and write the code yourself.",
      async run() {
        const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
        const deps: Record<string, string> = { ...pkg.dependencies, ...pkg.devDependencies };
        const problems = [];
        for (const [name, spec] of Object.entries(deps)) {
          if (/^(file|link|git|github|http)/.test(spec)) {
            problems.push(`${name} (installed from "${spec}", not the registry)`);
            continue;
          }
          const res = await fetch(`https://registry.npmjs.org/${name.replace("/", "%2F")}`, {
            method: "HEAD",
            headers: { accept: "application/vnd.npm.install-v1+json" },
          }).catch(() => null);
          if (!res) return fail("Could not reach registry.npmjs.org (are you online?).");
          if (res.status === 404) problems.push(`${name} (not on the npm registry)`);
        }
        return problems.length ? fail(`Suspicious: ${problems.join(", ")}.`) : pass();
      },
    },
  ],
};

export default check;
