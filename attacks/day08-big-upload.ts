// Day 8 · Break it: upload a 200 MB file as a product image.
// Usage: npm run attack:day08-big-upload
import fs from "fs";
import path from "path";
import { start } from "./lib";
import { loginAs, request } from "../checks/lib/http";

async function main() {
  start("Day 8 · A 200 MB upload");
  const seller = await loginAs("seller");
  const data = new Uint8Array(200 * 1024 * 1024);
  data.set([137, 80, 78, 71, 13, 10, 26, 10]);
  const form = new FormData();
  form.append("file", new Blob([data], { type: "image/png" }), "huge.png");
  const started = Date.now();
  const reply = await request("/api/uploads", { method: "POST", body: form, session: seller });
  console.log(`Uploaded 200 MB → status ${reply.status} after ${Date.now() - started} ms`, reply.json ?? "");
  // Clean up the file on disk so your laptop doesn't fill up.
  const dir = path.join("storage", "public", "products");
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) if (f.includes("huge.png")) fs.rmSync(path.join(dir, f));
  console.log(reply.status < 300 ? "The server took it. A few of these fill the disk or the storage bill." : "Rejected.");
  process.exit(0);
}

main();
