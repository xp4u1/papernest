# ADR-0003: Server actions as the write path

**Status:** Accepted

## Topic

How client components send data to the server to create or change records.

## Decision to make

Choose the mechanism for mutations: server actions, REST route handlers, or an RPC layer such as tRPC.

## Options

1. Next.js server actions (`"use server"` functions in `lib/actions/` and in route folders), called directly from forms and client components.
2. REST route handlers (`app/api/.../route.ts`) with `fetch` from the client.
3. tRPC or a similar typed RPC layer.
4. GraphQL.

## Decision

Option 1: server actions. Each action is a `"use server"` function that takes `FormData` or typed arguments and returns a result object. Errors are returned to the form as `{ error: string }` (German message), and success usually redirects or refreshes the page.

## Why

- Forms can call the action directly (`<Form action={...}>` or `startTransition`), so no endpoint, URL or JSON schema has to be written by hand.
- Types flow from the action signature to the caller without a second definition.
- The code shows the convention clearly: `lib/actions/*.ts` for shared actions, and `app/.../actions.ts` next to pages that own one feature.

## Consequences

- Actions are reachable as HTTP POST endpoints by anyone, so every action must check the session itself (see ADR-0012).
- No public JSON API exists. External integrations would need a new route handler (see ADR-0002).
- Actions need the `"use server"` directive at the top of the file. A missing directive is a silent bug, so it is a review point.
- Testing: actions are tested as plain async functions with mocked `db` and `auth` (see ADR-0027).
- Returned errors are plain strings, so the UI needs no error code mapping.
