// A tiny TCP proxy in front of the database, so a check (or game day) can "take the database offline"
// for one copy of the app without touching the real database.
import net from "net";

export async function startDbProxy(databaseUrl: string, port: number) {
  const target = new URL(databaseUrl);
  const upstreamPort = Number(target.port || 5432);
  let offline = false;
  const pairs: [net.Socket, net.Socket][] = [];

  const server = net.createServer((client) => {
    client.on("error", () => {}); // a reset during the outage is expected
    if (offline) return client.pause(); // accept, then never answer: like a network outage
    const upstream = net.connect(upstreamPort, target.hostname);
    client.pipe(upstream).pipe(client);
    client.on("error", () => upstream.destroy());
    upstream.on("error", () => client.destroy());
    pairs.push([client, upstream]);
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));

  // The same URL, pointing at the proxy. Remote databases (Neon) need their endpoint name and
  // relaxed certificate checks, because the address is now localhost.
  const proxied = new URL(databaseUrl);
  proxied.hostname = "127.0.0.1";
  proxied.port = String(port);
  if (!["localhost", "127.0.0.1"].includes(target.hostname)) {
    proxied.searchParams.set("sslmode", "no-verify");
    if (target.hostname.endsWith("neon.tech")) proxied.searchParams.set("options", `endpoint=${target.hostname.split(".")[0]}`);
  }

  return {
    url: proxied.toString(),
    // Stops all traffic both ways. Connections stay open but nothing gets through.
    goOffline() {
      offline = true;
      for (const [a, b] of pairs) {
        a.unpipe();
        b.unpipe();
        a.pause();
        b.pause();
      }
    },
    close() {
      for (const [a, b] of pairs) {
        a.destroy();
        b.destroy();
      }
      server.close();
    },
  };
}
