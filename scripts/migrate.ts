import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

// Arbitrary constant; serializes migrations if old and new containers overlap during a rolling release.
const MIGRATION_LOCK_ID = 727274;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const lock = await pool.connect();
try {
  await lock.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_ID]);
  await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
} finally {
  await lock
    .query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK_ID])
    .catch(() => {});
  lock.release();
  await pool.end();
}
