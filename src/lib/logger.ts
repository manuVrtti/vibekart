// App logging: prints to the terminal and ships each line to our log tool.
export function log(message: string) {
  const line = `[${new Date().toISOString()}] ${message}`;
  console.log(line);

  const url = process.env.LOG_URL;
  if (!url) return;
  fetch(url, {
    method: "POST",
    headers: { "content-type": "text/plain", authorization: `Bearer ${process.env.LOG_TOKEN}` },
    body: line,
  }).catch(() => {});
}
