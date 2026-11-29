// Starts production copies of VibeKart (next start) for the checks and scripts that need them:
// Day 17 (Lighthouse), Day 18 (load test, two servers) and Day 20 (database outage).
import { fork, type ChildProcess } from "child_process";
import http from "http";
import path from "path";
import { ensureFreshBuild } from "./files";

const NEXT_BIN = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
const BRIDGE = path.join(process.cwd(), "scripts", "server-bridge.cjs");

export type Server = {
  url: string;
  port: number;
  child: ChildProcess;
  sigterm: () => void; // like "kill -TERM <pid>", on every OS
  heap: () => Promise<number>; // heap in use after garbage collection, in bytes
  exited: Promise<number | null>;
  stop: () => Promise<void>;
};

// Builds the app if needed (about a minute), then makes sure the build is there.
export function buildOnce() {
  if (!ensureFreshBuild()) throw new Error("npm run build failed. Run it yourself to see why.");
}

async function waitUntilUp(url: string, child: ChildProcess, seconds = 60) {
  for (let i = 0; i < seconds * 2; i++) {
    if (child.exitCode !== null) throw new Error(`The server on ${url} stopped while starting.`);
    const ok = await fetch(url, { signal: AbortSignal.timeout(2000) }).then(() => true, () => false);
    if (ok) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`The server on ${url} didn't start within ${seconds} seconds.`);
}

// Starts `next start -p <port>`. Extra env (for example a different DATABASE_URL) overrides .env.local.
export async function startNext(port: number, env: Record<string, string> = {}, quiet = true): Promise<Server> {
  const child = fork(NEXT_BIN, ["start", "-p", String(port)], {
    env: { ...process.env, ...env, PORT: String(port), NODE_ENV: "production" },
    execArgv: ["--expose-gc", "--require", BRIDGE],
    stdio: quiet ? ["ignore", "ignore", "ignore", "ipc"] : ["ignore", "inherit", "inherit", "ipc"],
  });
  const exited = new Promise<number | null>((resolve) => child.on("exit", (code) => resolve(code)));
  const url = `http://localhost:${port}`;
  await waitUntilUp(url, child);
  return {
    url,
    port,
    child,
    exited,
    sigterm: () => child.send("sigterm"),
    heap: () =>
      new Promise((resolve) => {
        const onMessage = (m: { heap?: number }) => {
          if (m?.heap === undefined) return;
          child.off("message", onMessage);
          resolve(m.heap);
        };
        child.on("message", onMessage);
        child.send("heap");
      }),
    stop: async () => {
      if (child.exitCode === null) child.kill();
      await Promise.race([exited, new Promise((r) => setTimeout(r, 5000))]);
    },
  };
}

// A very small load balancer: sends each request to the next server in turn, skipping ones that are down.
export function startBalancer(port: number, targets: number[]) {
  let next = 0;
  const server = http.createServer((req, res) => {
    const body: Buffer[] = [];
    req.on("data", (chunk) => body.push(chunk));
    req.on("end", () => tryTarget(0));
    function tryTarget(tries: number) {
      const target = targets[next++ % targets.length];
      const upstream = http.request(
        { host: "127.0.0.1", port: target, method: req.method, path: req.url, headers: req.headers },
        (up) => {
          res.writeHead(up.statusCode ?? 502, up.headers);
          up.pipe(res);
        },
      );
      upstream.on("error", () => {
        if (tries + 1 < targets.length) return tryTarget(tries + 1); // that server is down: try another
        if (!res.headersSent) res.writeHead(502, { "content-type": "text/plain" });
        res.end("Bad gateway: no server is up");
      });
      upstream.end(Buffer.concat(body));
    }
  });
  return new Promise<{ url: string; close: () => void }>((resolve) =>
    server.listen(port, () => resolve({ url: `http://localhost:${port}`, close: () => server.close() })),
  );
}

// Two copies of the app behind the load balancer. The checks use 3200 (balancer), 3201 and 3202.
export async function startTwoServers(quiet = true, ports = [3200, 3201, 3202]) {
  buildOnce();
  const [front, one, two] = ports;
  const servers = await Promise.all([startNext(one, {}, quiet), startNext(two, {}, quiet)]);
  const balancer = await startBalancer(front, [one, two]);
  return {
    url: balancer.url,
    servers,
    stop: async () => {
      balancer.close();
      await Promise.all(servers.map((s) => s.stop()));
    },
  };
}
