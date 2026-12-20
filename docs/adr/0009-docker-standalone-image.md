# ADR-0009: Docker image with the Next.js standalone build

**Status:** Accepted

## Topic

How the application is packaged for deployment.

## Decision to make

Choose the packaging format and the shape of the image (base image, what is copied, how it is built).

## Options

1. Multi-stage Dockerfile on `node:24-alpine`, using Next.js `output: "standalone"` in the runtime stage.
2. Multi-stage Dockerfile that copies the full `node_modules` into the runtime image.
3. Buildpacks (Cloud Native Buildpacks) without a Dockerfile.
4. No container: run `next start` on a VM with a process manager.

## Decision

Option 1: a three-stage Dockerfile (`base` with pnpm enabled, `builder` runs `pnpm build` and `pnpm build:migrate`, `runner` copies `.next/standalone`, `.next/static`, `public`, the migration bundle, `drizzle/` and the entrypoint). The runtime runs as the unprivileged `node` user and exposes port 3000.

## Why

- The standalone output contains only the files the server needs, which keeps the image small (your summary: "small image").
- A multi-stage build keeps build tools and dev dependencies out of the final image.
- The same Dockerfile is used by the deploy workflow (ADR-0010).

## Consequences

- The builder stage sets a placeholder `BETTER_AUTH_SECRET` so that `next build` can evaluate `lib/auth.ts`. The real secret is only needed at runtime. This must stay in sync with the fail-fast check in `lib/auth.ts`.
- Environment variables that `NEXT_PUBLIC_*` need to exist at build time, because Next inlines them. Runtime secrets must not be `NEXT_PUBLIC_*`.
- Standalone output does not include everything: `public/` and `.next/static` are copied separately, and any new static folder must be added to the Dockerfile.
- The image needs both `node migrate.mjs` and `server.js` to be runnable, so the entrypoint is part of the contract (ADR-0008).
- Node version is pinned to 24 in the Dockerfile and in `package.json` `engines`, and `CONTRIBUTING.md` states the same requirement.
