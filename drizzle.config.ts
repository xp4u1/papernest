import "dotenv/config";
import { defineConfig } from "drizzle-kit";

/** drizzle-kit config: generates migrations from `db/schema.ts` into `./drizzle`. */
export default defineConfig({
  out: "./drizzle",
  schema: "./db/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
