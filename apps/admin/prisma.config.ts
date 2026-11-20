import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  // Migrations prefer the DIRECT (non-pooled) URL when provided.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL },
});
