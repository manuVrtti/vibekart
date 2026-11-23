// Read-only peeks into your database for checks that can't be seen through the API
// (password hashes, encrypted columns, audit rows). Uses DATABASE_URL from .env.local.
import pg from "pg";
import "../../scripts/load-env";

let pool: pg.Pool | null = null;

export async function sql(text: string, params: unknown[] = []) {
  pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
  const result = await pool.query(text, params);
  return result.rows as any[];
}

// Column names of a table, lowercased. Empty if the table doesn't exist.
export async function columnsOf(table: string) {
  const rows = await sql(
    "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1",
    [table],
  );
  return rows.map((r) => String(r.column_name).toLowerCase());
}

// Tables whose name contains a word, for example "audit".
export async function tablesLike(word: string) {
  const rows = await sql(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND lower(table_name) LIKE $1",
    [`%${word}%`],
  );
  return rows.map((r) => String(r.table_name));
}
