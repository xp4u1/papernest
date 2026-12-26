# ADR-0005: PostgreSQL as the only datastore

**Status:** Accepted

## Topic

Which database stores the application's data.

## Decision to make

Choose the database engine and decide whether any other store (cache, search engine, object storage) is needed.

## Options

1. PostgreSQL.
2. MySQL / MariaDB.
3. SQLite.
4. A document database (for example MongoDB).
5. PostgreSQL plus a separate search engine (for example Meilisearch or Elasticsearch).

## Decision

Option 1: PostgreSQL, version 18 in `compose.yaml` and for local development. It is the only persistent store. Search uses PostgreSQL `ilike` (see ADR-0022). Sessions are stored in the database by better-auth (see ADR-0011). No cache or object storage exists yet.

## Why

- The data is relational: books, authors, posts, comments, friendships, shelves and edit history reference each other (see ADR-0015 and ADR-0016).
- Features that need Postgres specifics are already in use: recursive CTEs for comment trees, gaps-and-islands for streaks, `jsonb` for activity payloads and changelogs, advisory locks for migrations (ADR-0007), and array columns for subjects and aliases.
- One database keeps backups, deployment and local setup simple.

## Consequences

- Postgres-specific SQL is used in places (`db.execute` in `lib/forum.ts` and `lib/streak.ts`), so the code is not portable to other databases.
- Search and any future caching may need extra infrastructure once data grows. For now nothing else runs.
- The database is a single point of failure, so backups and restore procedures are an operational responsibility. Production backups run on a schedule to S3-compatible storage through Dokploy (see the Deployment page in the [project wiki](https://github.com/xp4u1/papernest/wiki)).
- Local development needs Docker or a local Postgres (`compose.yaml`).
