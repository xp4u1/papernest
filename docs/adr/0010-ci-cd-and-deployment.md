# ADR-0010: CI/CD and deployment with GitHub Actions, GHCR and Dokploy

**Status:** Accepted

## Topic

How code is checked, how the image is built, and how a new version reaches the server.

## Decision to make

Choose the CI system, where images are stored, the deployment mechanism, and which checks gate a change.

## Options

1. GitHub Actions for checks and image build, GitHub Container Registry (GHCR) for images, Dokploy pulls via a webhook after each push to `main`.
2. Deploy from the Dokploy UI with Git-based builds (no image registry).
3. A hosted PaaS (Vercel, Render, Fly.io) with its own build pipeline.
4. Manual `docker build` and upload from a developer machine.

## Decision

Option 1, as implemented in `.github/workflows/`:

- `code-quality.yml` (every push): `pnpm lint`, `prettier --check`, `pnpm test` (Vitest).
- `e2e.yml` (pushes to `main` and every pull request): `drizzle-kit migrate` against a Postgres service, build, install Playwright Chromium, run `playwright test`, upload the report.
- `deploy.yml`: on push to `main`, build the Docker image and push it to `ghcr.io/<repo>`, then call the Dokploy webhook (`DOKPLOY_WEBHOOK` secret), which makes Dokploy pull and restart the service.

## Why

- GitHub Actions gives us better integration with the development workflow than a self-hosted CI: check results and gates appear directly in pull requests and the GitHub UI, so a change can be blocked until the checks pass.
- Our VPS is not powerful. Building the image on the production server would compete with the running app for CPU and memory and would make deployments slow, so images are built on GitHub runners and only pulled on the server.
- GitHub is already the source host, so Actions and GHCR need no extra accounts.
- Dokploy runs the container and can pull a new image on a webhook; the registry decouples building from running.
- Gating on lint, formatting, unit tests and E2E keeps `main` deployable.

## Consequences

- Deployment happens on every push to `main`. There is no staging environment and no manual approval step.
- The deploy job does not wait for the checks. Deploy runs on every push to `main` independently of the Code Quality and E2E workflows, so a red `main` can still be deployed unless branch protection or workflow dependencies are added.
- Migrations run at container start (ADR-0008), so a deploy is also a database change.
- The Dokploy webhook is a secret; anyone holding it can trigger a redeploy.
- Action versions are pinned to major versions (for example `actions/checkout@v7`), so breaking changes in the actions are picked up automatically within the major version.
