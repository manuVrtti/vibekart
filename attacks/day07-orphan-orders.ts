// Day 7 · Break it: delete a user and look for orders that now belong to nobody.
// The delete runs inside a transaction that is rolled back, so your data is left as it was.
// Usage: npm run attack:day07-orphan-orders
import pg from "pg";
import "../scripts/load-env";
import { start } from "./lib";

async function main() {
  start("Day 7 · Orphaned orders");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    await client.query("BEGIN");
    const { rows: users } = await client.query("SELECT id FROM users WHERE email = 'delete-me@vibekart.test'");
    if (!users.length) throw new Error("delete-me@vibekart.test is not in the database. Run npm run db:seed.");
    const id = users[0].id;
    // A typical "delete user" from an admin tool: their addresses, then the user.
    await client.query("DELETE FROM addresses WHERE user_id = $1", [id]);
    await client.query("DELETE FROM users WHERE id = $1", [id]);
    console.log(`Deleted user #${id} (delete-me@vibekart.test).`);
    const { rows } = await client.query(
      "SELECT o.id, o.user_id, o.total FROM orders o WHERE o.user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = o.user_id)",
    );
    console.log(`Orders pointing at a user who no longer exists: ${rows.length}`);
    rows.forEach((o) => console.log(`  order #${o.id} → user #${o.user_id} (Rs. ${o.total})`));
  } catch (err) {
    console.log(`The database refused: ${err instanceof Error ? err.message : err}`);
    console.log("That's a foreign key doing its job.");
  } finally {
    await client.query("ROLLBACK").catch(() => {});
    await client.end();
  }
  console.log("\n(Rolled back: nothing was really deleted.)");
  process.exit(0);
}

main();
