// Loaded into each production server started by npm run load, npm run two-servers and the checks.
// Windows can't send real signals to a Node process, so the parent sends a message instead:
//   "sigterm" -> process.emit("SIGTERM"): your process.on("SIGTERM") handler runs, as on Linux.
//   "heap"    -> runs garbage collection and replies with the heap size in bytes.
process.on("message", (message) => {
  if (message === "sigterm") process.emit("SIGTERM", "SIGTERM");
  if (message === "heap") {
    if (global.gc) global.gc();
    process.send?.({ heap: process.memoryUsage().heapUsed });
  }
});
