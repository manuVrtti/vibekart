import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

// Asks the database one tiny question. Waits up to 10 seconds, because a sleeping Neon database needs a moment to wake up.
async function databaseConnected() {
  const question = prisma.$queryRaw`SELECT 1`.then(() => true, () => false);
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 10000));
  return Promise.race([question, timeout]);
}

export default async function HealthPage() {
  const connected = await databaseConnected();
  return (
    <div className="card mx-auto max-w-md space-y-2">
      <h1 className="text-2xl font-bold">VibeKart health</h1>
      <p>app: running</p>
      <p>{connected ? "database: connected" : "database: not connected"}</p>
      {!connected && <p className="text-sm text-gray-600">Check DATABASE_URL in your .env.local file, then restart npm run dev.</p>}
    </div>
  );
}
