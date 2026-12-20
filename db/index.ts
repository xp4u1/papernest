import { drizzle } from "drizzle-orm/node-postgres";
import process from "node:process";

import * as schema from "./schema";

/**
 * Shared Drizzle client for the app, with the schema attached so that
 * `db.query.<table>` works. Reads `DATABASE_URL` once, at import time.
 */
export const db = drizzle(process.env.DATABASE_URL!, { schema });
