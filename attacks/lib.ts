// Small helpers shared by the attack scripts.
import http from "http";
import { assertSafeTarget, SAFETY_RULE } from "../checks/lib/target";

// Every attack script starts here: refuse apps you don't own, and say what we're doing.
export function start(title: string) {
  assertSafeTarget();
  console.log(SAFETY_RULE + "\n");
  console.log(`\x1b[1m${title}\x1b[0m\n`);
}

// Serves one HTML page on another port, to play "the attacker's website".
export function servePage(port: number, html: string, note: string) {
  http.createServer((_req, res) => res.writeHead(200, { "content-type": "text/html" }).end(html)).listen(port, () => {
    console.log(`The attacker's page is running at http://localhost:${port}`);
    console.log(note);
    console.log("\nPress Ctrl+C to stop it.");
  });
}
