# ADR-0026: Pure rules in separate modules from database access

**Status:** Accepted

## Topic

How shared business rules are organized so that client components and unit tests can use them without a database.

## Decision to make

Choose whether rules live next to database code or in their own modules, and how client code may import them.

## Options

1. Pure rule modules without database imports (for example `lib/profile-visibility-rules.ts`, `lib/moderation.ts`, `lib/author-editor.ts`, `lib/book-editor.ts`), and separate modules that do database work (for example `lib/profile-visibility.ts` imports `db`) (current approach).
2. All helpers in one module with database access.
3. Rules only in the database.
4. Duplicate the rules in client and server code.

## Decision

Option 1. The naming and placement are the convention:

- A module that imports `@/db` is server-only and must not be imported by client components.
- Client components import only modules without database imports. `profile-visibility-rules.ts` says so in its header; `components/settings-sheet.tsx` imports `PROFILE_VISIBILITY_OPTIONS` from it.
- Rules are pure functions that receive values, so `*.test.ts` files test them without mocks.

## Why

- Importing the database client into a browser bundle would break the build or leak configuration.
- Pure functions are the easiest to test (no database, no session).
- The same rule (for example, who may view a profile) is then used by the server page and tested in isolation.

## Consequences

- Developers must know which modules are safe for the client. A wrong import usually fails at build time, but the rule is not enforced by a lint rule.
- Some files mix concerns today: `lib/book-editor.ts` is client-safe, but `lib/library.ts` is server-only. This is correct but easy to misread.
- A rule may be split across two files (the pure check and the database read); both must be kept together in review.
- Test coverage of the pure modules is high; the database-dependent parts rely on action tests with mocks (ADR-0027).
