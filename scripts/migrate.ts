/**
 * Applies the pending Drizzle migrations from `./drizzle` to the database in
 * `DATABASE_URL`. Runs on container start (see `docker-entrypoint.sh`).
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

// Arbitrary constant; serializes migrations if old and new containers overlap during a rolling release.
const MIGRATION_LOCK_ID = 727274;

/** Connection pool for the migration run. */
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
/** Dedicated connection that holds the advisory lock while migrating. */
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
