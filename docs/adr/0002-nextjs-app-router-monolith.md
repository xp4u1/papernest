# ADR-0002: Next.js App Router as a full-stack monolith

**Status:** Accepted

## Topic

Framework and project shape: one application that serves the UI and the data logic, or a separate frontend and backend.

## Decision to make

Choose the web framework and decide whether the API is a separate service.

## Options

1. Next.js App Router, UI and server logic in one project (server components, server actions, few route handlers).
2. Next.js Pages Router.
3. Separate frontend (for example Vite + React) and backend (for example Express, Fastify or NestJS) with a REST or GraphQL API.
4. A full-stack framework other than Next.js (for example Remix / React Router, SvelteKit).

## Decision

Option 1: a single Next.js App Router project. Pages and layouts are React server components that read the database directly. Writes go through server actions (ADR-0003). The only route handler is the auth endpoint (`app/api/auth/[...auth]/route.ts`).

## Why

- Easy routes and no separation between backend and frontend.
- Fewer moving parts to deploy: one container, one codebase, one set of types (ADR-0001).
- The app is a small community product, so a separate API would add a second deployment and a second contract to maintain.

## Consequences

- Page and data logic live next to each other. Reads in server components need no extra API layer.
- The database is reached only from the server. Client components import pure helpers only (see ADR-0026).
- The app is coupled to Next.js conventions. The current code uses Next 16 with `params` and `searchParams` as promises (`await params`), which is a version-specific detail new contributors must know.
- Other clients (a mobile app, for example) cannot use the UI logic; they would need a new API.
- Route handlers are not the public API. If an external API is needed later, it becomes a new decision.
