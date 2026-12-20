# ADR-0029: Configuration and secrets through environment variables

**Status:** Accepted

## Topic

How runtime configuration (database URL, auth secret, OAuth credentials, base URL) reaches the application.

## Decision to make

Choose where configuration comes from in each environment, and how missing or invalid values are handled.

## Options

1. Environment variables, read directly from `process.env` where needed; a `.env` file locally (`.env.template` in the repo) and the orchestrator's environment in production (current approach).
2. A typed configuration module that validates all variables at startup (for example with zod or envalid).
3. A secrets manager (Vault, cloud secret stores) fetched at startup.
4. Config files committed per environment.

## Decision

Option 1. Variables in use: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `PLAYWRIGHT_BASE_URL`, `POSTGRES_PASSWORD` (compose only). `.env.template` documents them with placeholder values. `dotenv` is loaded in `drizzle.config.ts` and `playwright.config.ts`. `BETTER_AUTH_SECRET` is checked at startup in `lib/auth.ts` and the process refuses to start without it. `DATABASE_URL` is read with a non-null assertion in `db/index.ts`.

## Why

- Environment variables are supported natively by Node, Docker and Dokploy, so no extra tooling is needed.
- The `.env` file stays out of git; the template documents what to set.

## Consequences

- Only some variables fail fast. A missing `DATABASE_URL` fails later, at the first query, with a less clear error. Validating all variables at startup is an open improvement (option 2).
- Variables read in client code must be `NEXT_PUBLIC_*`, which are inlined at build time. No such variable exists today; this must be remembered when adding one.
- The Docker build sets a placeholder secret, so the build never needs the real one (ADR-0009).
- Secrets live in Dokploy's configuration, outside the repo. Rotating a secret means updating Dokploy and restarting the service.
- `BETTER_AUTH_URL` defaults to `http://localhost:3000` when unset, so a forgotten variable in production produces wrong callback URLs rather than an error.
