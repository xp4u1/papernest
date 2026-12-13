import { describe, expect, it } from "vitest";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Builds the relational queries without connecting, to check that the
// relations between edit_log and user resolve.
const db = drizzle(
  new Pool({ connectionString: "postgres://localhost/unused" }),
  {
    schema,
  },
);

describe("edit_log relations", () => {
  it("builds the moderation feed query", () => {
    const query = db.query.editLog.findMany({
      with: {
        book: { columns: { id: true, title: true } },
        author: { columns: { id: true, name: true } },
        user: { columns: { username: true } },
        reviewer: { columns: { username: true } },
      },
    });
    expect(query.toSQL().sql).toContain('"edit_log"');
  });
});
