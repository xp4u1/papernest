# ADR-0008: Migrations run at container startup

**Status:** Accepted

## Topic

When and by whom migrations are applied in production.

## Decision to make

Choose the moment the database is migrated: before deployment as a separate job, in the CI pipeline, manually by an operator, or automatically when the app container starts.

## Options

1. Container entrypoint runs the migration script, then starts the server (`docker-entrypoint.sh`).
2. A separate migration job or container that runs before the app starts.
3. A CI pipeline step that connects to the production database.
4. Manual migration by an operator.

## Decision

Option 1: `docker-entrypoint.sh` runs `node migrate.mjs` and then `exec node server.js`. The migration script is idempotent: Drizzle records applied migrations and skips them, and the advisory lock serializes concurrent starts (ADR-0007).

## Why (proposed, to confirm)

- Our Dokploy deployment requires migrations to run at every startup, so the container runs them itself and no separate migration step has to be configured.
- Every deployed version starts with a database that matches its code, without a manual step.
- We already deploy to a Docker Swarm (Dokploy manages it), which performs rolling updates with several containers overlapping. Running migrations at startup works there, because every replica runs the same idempotent script and the advisory lock (ADR-0007) serializes them. A separate migration job remains the alternative if startup migrations become a problem with several replicas.

## Consequences

- A failing migration stops the container from starting. The orchestrator then restarts it in a loop. This is the intended safety behavior, but it must be watched.
- Startup takes longer when a migration is slow, and the app is not reachable during that time.
- Multiple replicas starting at once rely on the advisory lock. The lock is only as good as the connection (the lock connection is held for the whole migration run).
- Migrations must be written so that the previous container version still works while the new one starts (expand, then contract), because old and new containers can overlap during a rolling release.
- The migration script and the app share a Docker image, so a rollback of the image also rolls the code back but does not undo applied migrations.
- **Rollbacks do not work for versions that contain database migrations.** Once a version with a new migration has started, the database is on the new schema. Rolling back to an older image then runs the old code against the new schema, which can break it. A rollback is only safe for versions without migrations in the change. Fixing a bad migration means shipping a new forward migration (ADR-0007).
