# ADR-0006: Drizzle ORM with the schema in code

**Status:** Accepted

## Topic

How the application talks to PostgreSQL and where the database structure is defined.

## Decision to make

Choose a data access layer and decide whether the schema is defined in code or in SQL files / a visual tool.

## Options

1. Drizzle ORM with the schema defined in TypeScript (`db/schema.ts`).
2. Prisma (schema file in its own DSL, generated client).
3. Kysely (type-safe query builder, no schema-generated migrations).
4. Raw SQL with a driver such as `pg` only.
5. TypeORM or Sequelize.

## Decision

Option 1: Drizzle ORM (`drizzle-orm` 0.45) with the Node Postgres driver (`pg`). Tables, enums, indexes, checks and relations are declared in `db/schema.ts`. The relational query API (`db.query.<table>.findMany`) is used for reads with nested data, the query builder for writes and joins, and `db.execute` with raw SQL where needed.

## Why

- The schema is plain TypeScript, so it is type-checked with the rest of the code (ADR-0001) and reviewed like any other code.
- Drizzle stays close to SQL. Raw SQL can be used without fighting the abstraction (recursive CTEs in `lib/forum.ts`).
- Migrations are generated from the schema by `drizzle-kit` (ADR-0007).
- Lightweight at runtime and works well with Next.js server code.

## Consequences

- Developers must know SQL to use the builder well. Some queries drop into `db.execute` with untyped rows (`result.rows` is cast manually in `lib/forum.ts`).
- Schema changes require running `drizzle-kit generate`. Forgetting this leaves the migrations out of sync.
- Drizzle version upgrades can change generated SQL, so migration files should be reviewed.
- Relations (`relations(...)` in `db/schema.ts`) are separate from foreign keys and must be kept consistent with them.
- Tests use the same database layer, so `db/relations.test.ts` checks the relation definitions.
