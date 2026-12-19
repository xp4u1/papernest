# ADR-0007: Migration workflow (generated SQL, applied by a custom script)

**Status:** Accepted

## Topic

How schema changes are written, stored and applied to the database.

## Decision to make

Choose how migrations are created, how they are applied in each environment, and how concurrent runs are prevented.

## Options

1. `drizzle-kit generate` produces SQL files in `./drizzle`, committed to git; applied with the Drizzle migrator.
2. Hand-written SQL migrations (for example with dbmate or Flyway).
3. Migration tool that runs as a separate CI/CD step.

## Decision

Option 1: `drizzle-kit generate` creates versioned SQL files in `drizzle/`, which are committed. They are applied by:

- `scripts/migrate.ts`, bundled to `migrate.mjs` with Vite (`vite.migrate.config.ts`), which runs the Drizzle migrator (ADR-0008) inside a Postgres advisory lock (`pg_advisory_lock` with a fixed id `727274`);
- `pnpm exec drizzle-kit migrate` in local development (`CONTRIBUTING.md`) and in the E2E CI job.

## Why

- Migration files are reviewable and reproducible: the same SQL runs in every environment, in the same order.
- The advisory lock makes sure two containers starting during a rolling deploy do not run migrations at the same time.
- Drizzle generates the SQL from the schema, so schema and migrations cannot silently drift apart in code review.

## Consequences

- Every schema change needs a generated migration file committed in the same change.
- Applied migrations are not rolled back automatically. A bad migration needs a new forward migration.
- Rolling back the application image does not roll back the database. If a version contains migrations, going back to an earlier image is not safe (see ADR-0008).
- The migration script is a separate build artifact (`migrate.mjs`), so it must be kept in sync with the Drizzle version.
