# syntax=docker/dockerfile:1.7
ARG BUN_VERSION=1.4

FROM oven/bun:${BUN_VERSION} AS base
WORKDIR /app
ENV NUXT_TELEMETRY_DISABLED=1

# Dependencies. The Font Awesome Pro token is passed as a build secret and never stored in a layer.
FROM base AS deps
COPY package.json bun.lock* bunfig.toml* .npmrc ./
RUN --mount=type=secret,id=fontawesome_token,env=FONTAWESOME_PACKAGE_TOKEN \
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
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build /app/.output ./.output
USER bun
EXPOSE 3000
CMD ["bun", ".output/server/index.mjs"]
