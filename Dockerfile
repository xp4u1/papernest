FROM node:24-alpine AS base
RUN corepack enable && corepack prepare pnpm@11.28.6 --activate

# ==========

FROM base AS builder

WORKDIR /app
ENV BETTER_AUTH_SECRET="temporary_set_for_build_purposes"
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
RUN pnpm build && pnpm build:migrate

# ==========

FROM base AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=builder --chown=node:node /app/public ./public

RUN mkdir .next
RUN chown node:node .next

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

# Migrations run on container start (see docker-entrypoint.sh)
COPY --from=builder --chown=node:node /app/dist-migrate/migrate.mjs ./migrate.mjs
COPY --from=builder --chown=node:node /app/drizzle ./drizzle
COPY --chown=node:node docker-entrypoint.sh ./docker-entrypoint.sh

USER node

EXPOSE 3000
CMD ["./docker-entrypoint.sh"]
