# ADR-0027: Testing strategy (Vitest for units, Playwright for end-to-end)

**Status:** Accepted

## Topic

What is tested, with which tools, and against which database.

## Decision to make

Choose the unit test runner, the end-to-end tool, how the database is handled in tests, and which checks gate the build.

## Options

1. Vitest for unit tests of pure functions and server actions (with mocked database and auth); Playwright for end-to-end tests against a real database with seeded fixtures (current approach).
2. Jest for unit tests; Cypress for end-to-end.
3. Integration tests against a real database for everything, no mocks.
4. Manual testing only.

## Decision

Option 1:

- `vitest run` runs `**/*.test.ts(x)` and excludes `e2e/` (`vitest.config.ts`). Action tests mock `@/db`, `@/lib/auth` and `next/headers` with `vi.mock`.
- `playwright test` runs `e2e/*.spec.ts` against `pnpm dev` locally or the standalone build in CI. `e2e/fixtures.ts` creates users, authors and books in the database and logs in by session.
- CI runs unit tests in `code-quality.yml` and E2E in `e2e.yml` (ADR-0010).

## Why

- Pure functions and action logic are fast to test in isolation, so most rules get tests.
- Playwright tests the flows users actually use (login-gated pages, forms, redirects) with a real database, which catches errors that mocks hide.
- Vitest is fast and works with TypeScript without extra setup.

## Consequences

- Action tests check the mock setup, not the SQL. A wrong query is only found by E2E or manual checks.
- E2E tests need a running database and a seed step; a failing seed fails many tests at once.
- The Playwright config builds the app or starts the dev server, so E2E is slower than unit tests.
- Coverage is not measured or enforced.
- Some files have no test (for example the shadcn UI components and most page components). The gap is accepted; E2E covers the main flows.
