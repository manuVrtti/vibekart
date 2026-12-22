// Control panel for the mocks.
//   /console      a web page for you: rotate keys, switch services off, read the inbox
//   /__admin/...  the same controls as JSON, used by the check and attack scripts
import { keys, state } from "./state";
import { capturePayment } from "./razorpay";
import { createCode } from "./oauth";
import { send, sendHtml, type Req, type Res } from "./http";

const SERVICES = ["llm", "mail", "logs"];

export async function handleAdmin(req: Req, res: Res, path: string, query: URLSearchParams) {
  const post = req.method === "POST";

  if (path === "/__admin/keys/check") send(res, 200, keys.check(query.get("key") ?? ""));
  else if (post && path.startsWith("/__admin/keys/rotate/")) send(res, 200, { key: keys.rotate(path.split("/").pop()!) });
  else if (path === "/__admin/email") send(res, 200, { mode: state.email.mode, messages: state.email.inbox.filter((m) => !query.get("to") || m.to === query.get("to")) });
  else if (path === "/__admin/sms") send(res, 200, { messages: state.sms.inbox.filter((m) => !query.get("to") || m.to === query.get("to")) });
  else if (post && path === "/__admin/email/mode") {
    state.email.mode = req.json().mode;
    send(res, 200, { mode: state.email.mode });
  } else if (path === "/__admin/llm" && !post) send(res, 200, state.llm);
  else if (post && path === "/__admin/llm/mode") {
    state.llm.mode = req.json().mode;
    send(res, 200, { mode: state.llm.mode });
  } else if (post && path === "/__admin/llm/reset") {
    Object.assign(state.llm, { requests: [], costRupees: 0, calls: 0 });
    send(res, 200, { ok: true });
  } else if (path === "/__admin/razorpay" && !post) {
    const r = state.razorpay;
    send(res, 200, { orders: [...r.orders.values()].map(({ secret, ...o }) => o), payments: [...r.payments.values()], refunds: r.refunds });
  } else if (post && path === "/__admin/razorpay/mode") {
    Object.assign(state.razorpay, req.json());
    send(res, 200, { failOrders: state.razorpay.failOrders, failRefunds: state.razorpay.failRefunds, dropWebhooks: state.razorpay.dropWebhooks, slowOrdersMs: state.razorpay.slowOrdersMs });
  } else if (post && path === "/__admin/razorpay/capture") {
    const { order_id, webhook } = req.json();
    const result = await capturePayment(order_id, webhook !== false);
    if (result) send(res, 200, result);
    else send(res, 404, { error: "Unknown order" });
  } else if (post && path === "/__admin/oauth/code") {
    const { provider, email, verified } = req.json();
    send(res, 200, { code: createCode(provider, email, verified === true) });
  } else if (path === "/__admin/analytics") {
    const since = query.get("since") ?? "";
    send(res, 200, { visits: state.analytics.filter((v) => v.at >= since) });
  } else if (path === "/__admin/logs") {
    const since = query.get("since") ?? "";
    send(res, 200, { lines: state.logs.filter((l) => l.at >= since) });
  } else if (path === "/console" && !post) sendHtml(res, consolePage());
  else if (post && path.startsWith("/console/")) {
    const [, , what, value] = path.split("/");
    if (what === "rotate" && SERVICES.includes(value)) keys.rotate(value);
    if (what === "email") state.email.mode = value === "off" ? "off" : "on";
    if (what === "llm") state.llm.mode = value as typeof state.llm.mode;
    res.writeHead(303, { location: "/console" });
    res.end();
  } else return false;
  return true;
}

function consolePage() {
  const button = (action: string, label: string) =>
    `<form method="post" action="${action}" style="display:inline"><button>${label}</button></form>`;
  const keyRows = SERVICES.map(
    (s) => `<tr><td>${s}</td><td><code>${keys.current(s)}</code></td><td>${button(`/console/rotate/${s}`, "Rotate key")}</td></tr>`,
  ).join("");
  const emails = state.email.inbox
    .slice(-15)
    .reverse()
    .map((m) => `<li><b>${m.to}</b>: ${m.subject}<br><small>${m.text}</small></li>`)
    .join("");
  return `<!doctype html><html><head><title>VibeKart mocks</title>
<style>body{font-family:sans-serif;max-width:900px;margin:2rem auto}td{padding:4px 8px}code{background:#eee;padding:2px}</style></head><body>
<h1>VibeKart mock services</h1>
<p>Fake providers for local development. Nothing here is real.</p>
<h2>API keys (provider console)</h2><table>${keyRows}</table>
<h2>Email service: ${state.email.mode.toUpperCase()}</h2>${button("/console/email/on", "Switch on")} ${button("/console/email/off", "Switch off")}
<h2>AI provider: ${state.llm.mode}</h2><p>Calls: ${state.llm.calls} · Cost so far: ₹${state.llm.costRupees.toFixed(2)}</p>
${button("/console/llm/normal", "Normal")} ${button("/console/llm/ratelimit", "Simulate 429s")} ${button("/console/llm/outage", "Simulate outage")}
<h2>Latest emails</h2><ul>${emails || "<li>No emails yet</li>"}</ul>
</body></html>`;
}
