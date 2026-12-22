// Day 0 · Your first day at VibeKart (Production readiness)
// Check passes when: VibeKart runs on your laptop and the health page shows the database connected.
// (Your starting score is recorded by npm run check.) This is a setup check: it's not part of the score.
import { fail, pass, type DayCheck } from "./lib/runner";
import { request } from "./lib/http";

const check: DayCheck = {
  day: 0,
  title: "Your first day at VibeKart",
  items: [
    {
      title: "The health page says \"database: connected\" (/health)",
      hint: "Open .env.local and check DATABASE_URL and DIRECT_URL. They start with postgresql:// and come from Neon > Connect. Then restart npm run dev.",
      async run() {
        const reply = await request("/health", { timeoutMs: 30000 });
        if (reply.status !== 200) return fail(`The health page answered with status ${reply.status}.`);
        return reply.text.includes("database: connected") ? pass() : fail("The app is running, but it can't reach your database yet.");
      },
    },
    {
      title: "VibeKart's home page opens",
      hint: "If the database is connected but this fails, the tables are missing. Run: npm run db:migrate and then npm run db:seed",
      async run() {
        const reply = await request("/", { timeoutMs: 30000 });
        return reply.status === 200 ? pass() : fail(`The home page answered with status ${reply.status}.`);
      },
    },
  ],
};

export default check;
