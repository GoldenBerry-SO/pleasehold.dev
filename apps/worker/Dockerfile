# ABOUTME: Multi-stage Docker build for the pleasehold background worker service.
# ABOUTME: Uses turbo prune for minimal monorepo context, processes notification jobs via BullMQ.

# What the running service starts from: Node and nothing that installs or builds packages.
FROM node:22.24.0-alpine AS runtime
RUN apk add --no-cache libc6-compat

FROM runtime AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@10.30.1 --activate

FROM base AS pruner
RUN pnpm add -g turbo@2.4.4
WORKDIR /app
COPY . .
RUN turbo prune @pleasehold/worker --docker

FROM base AS manifests
WORKDIR /app
COPY --from=pruner /app/out/json/ .
# Strip overrides for packages not in any Docker-built app (e.g. astro).
# Must patch both package.json AND pnpm-lock.yaml so --frozen-lockfile sees matching config.
# Also inject missing zod package entries that turbo prune omits (scoped override bug).
COPY --from=pruner /app/pnpm-lock.yaml /tmp/original-pnpm-lock.yaml
COPY scripts/patch-pruned-lockfile.mjs /tmp/
RUN node /tmp/patch-pruned-lockfile.mjs

FROM manifests AS installer
RUN pnpm install --frozen-lockfile

FROM installer AS builder
COPY --from=pruner /app/out/full/ .
COPY --from=pruner /app/tsconfig.json ./tsconfig.json
RUN pnpm turbo build --filter=@pleasehold/worker...

# The packages the built service imports, without the tools that build and test it.
# Lifecycle scripts stay off: the root "prepare" calls husky, a development tool this
# install leaves out, and the only packages allowed a build script are development tools.
FROM manifests AS prod-deps
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

FROM runtime AS runner
# The service never installs a package, so the package managers that come with Node stay out of it.
RUN rm -rf /usr/local/lib/node_modules /opt/yarn-v* \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
WORKDIR /app
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 appuser

# Install Infisical CLI (optional runtime secret injection)
RUN apk add --no-cache bash curl && \
    curl -1sLf 'https://dl.cloudsmith.io/public/infisical/infisical-cli/setup.alpine.sh' | bash && \
    apk add --no-cache infisical || true

# Infisical credentials must be provided at runtime (docker run -e / k8s secrets),
# NOT baked into the image. Only INFISICAL_DOMAIN is safe to set as a default.
ENV INFISICAL_DOMAIN=https://infisical.goldenberry.so

COPY --from=prod-deps /app/ .
COPY --from=builder /app/apps/worker/dist ./apps/worker/dist
COPY --from=builder /app/packages/db/migrate.mjs ./packages/db/migrate.mjs
COPY --from=builder /app/packages/db/drizzle ./packages/db/drizzle
COPY scripts/docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh
USER appuser
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["sh", "-c", "node packages/db/migrate.mjs && exec node apps/worker/dist/index.js"]
