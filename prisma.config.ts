// Prisma settings: where the schema and migrations live, and which database to change.
import "./scripts/load-env";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need the direct (unpooled) connection string.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  },
});
