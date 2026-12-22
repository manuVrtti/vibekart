// The mock services: fake email/SMS, AI provider, Razorpay, Google/GitHub login, log tool, analytics and an "internal" server.
// Start with: npm run mocks   (then open http://localhost:4000/console)
import "../scripts/load-env";
import http from "http";
import { handleEmail } from "./email";
import { handleLlm } from "./llm";
import { handleRazorpay } from "./razorpay";
import { handleLogs, handleAnalytics, handleInternal } from "./other";
import { handleOauth } from "./oauth";
import { handleAdmin } from "./admin";
import { send, type Req } from "./http";

const PORT = Number(process.env.MOCKS_PORT || 4000);

const server = http.createServer(async (request, res) => {
  const req = request as Req;
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);

  // Let the browser call the mocks from the VibeKart page.
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "content-type, authorization",
      "access-control-allow-methods": "GET, POST",
    });
    return res.end();
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  req.body = Buffer.concat(chunks).toString("utf8");
  req.json = () => {
    try {
      return JSON.parse(req.body || "{}");
    } catch {
      return {};
    }
  };

  try {
    const path = url.pathname;
    const handled =
      (await handleEmail(req, res, path)) ||
      (await handleLlm(req, res, path)) ||
      (await handleRazorpay(req, res, path)) ||
      handleOauth(req, res, path, url.searchParams) ||
      handleLogs(req, res, path) ||
      handleAnalytics(req, res, path) ||
      handleInternal(req, res, path) ||
      (await handleAdmin(req, res, path, url.searchParams));
    if (!handled) send(res, 404, { error: "Not found" });
  } catch (err) {
    console.error(err);
    send(res, 500, { error: "Mock error" });
  }
});

server.listen(PORT, () => {
  console.log(`VibeKart mocks running on http://localhost:${PORT}`);
  console.log(`Open http://localhost:${PORT}/console to rotate keys or switch services off.`);
});
