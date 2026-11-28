// Runs once when the server starts. We use it to start the scheduled jobs.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { runDailyDigest } = await import("./lib/cron");

  const EVERY_HOUR = 60 * 60 * 1000;
  const digest = setInterval(() => {
    runDailyDigest().catch((err) => console.error("Daily digest failed", err));
  }, EVERY_HOUR);

  // Clean shutdown: stop the scheduled jobs and exit when the host stops the server.
  process.on("SIGTERM", () => {
    clearInterval(digest);
    process.exit(0);
  });
}
