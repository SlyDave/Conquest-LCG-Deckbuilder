# syntax=docker/dockerfile:1.7
ARG BUN_VERSION=1.4

FROM oven/bun:${BUN_VERSION} AS base
WORKDIR /app
ENV NUXT_TELEMETRY_DISABLED=1

# Dependencies. The Font Awesome Pro token is passed as a build secret and never stored in a layer.
FROM base AS deps
COPY package.json bun.lock* bunfig.toml* .npmrc ./
RUN --mount=type=secret,id=fontawesome_token \
    FONTAWESOME_PACKAGE_TOKEN="$(cat /run/secrets/fontawesome_token)" \
    bun install --frozen-lockfile --ignore-scripts

# Development: source is bind-mounted by docker compose.
FROM base AS dev
ENV NODE_ENV=development
COPY --from=deps /app/node_modules ./node_modules
EXPOSE 3000 24678
CMD ["sh", "-c", "bun install && bun run dev --host 0.0.0.0"]

# Production build.
FROM base AS build
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bunx nuxt prepare && bun run build

FROM oven/bun:${BUN_VERSION}-slim AS prod
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 \
    DATA_DIR=/app/data \
    MIGRATIONS_DIR=/app/migrations \
    DATABASE_URL=/var/lib/conquest/conquest.sqlite \
    UPLOADS_DIR=/var/lib/conquest/uploads
COPY --from=build /app/.output ./.output
# Reference data read at runtime (seed, rulings, ban list, TTS lookup). Images are already in .output.
COPY --from=build /app/data/seed ./data/seed
COPY --from=build /app/data/rules ./data/rules
COPY --from=build /app/data/banlist.md ./data/banlist.md
COPY --from=build /app/server/db/migrations ./migrations
RUN mkdir -p /var/lib/conquest && chown bun:bun /var/lib/conquest
VOLUME /var/lib/conquest
USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD bun -e "fetch('http://127.0.0.1:3000/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["bun", ".output/server/index.mjs"]
