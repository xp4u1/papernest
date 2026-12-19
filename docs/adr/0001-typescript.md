# ADR-0001: TypeScript for the whole codebase

**Status:** Accepted

## Topic

Which language the application, its tests and its build tooling are written in.

## Decision to make

Pick one language for server code, client code and scripts, and decide how strictly it is checked.

## Options

1. JavaScript with JSDoc types.
2. TypeScript (`.ts` / `.tsx`) with `strict` checking.
3. A different language for the backend (for example Go or Python) and TypeScript only in the browser.

## Decision

Option 2: TypeScript everywhere (`.ts` for logic, `.tsx` for React components). `tsc --noEmit` runs against the whole project, including tests, migration scripts and config files.

## Why

- One language across server actions, client components, database schema and tests (see ADR-0002 and ADR-0006).
- Drizzle infers row and insert types directly from `db/schema.ts`, so the schema is the single source of truth for types.
- Next.js and the libraries we use (better-auth, Drizzle, Playwright, Vitest) ship TypeScript types.

## Consequences

- Types are checked at build time and in the editor, so refactors such as renaming a column surface as compile errors.
- Developers need TypeScript knowledge, and generic-heavy library code (for example Drizzle's query types) can produce hard-to-read errors.
- The migration bundle and config files are TypeScript too, which means they also need a build step (see ADR-0008).
