ARG NODE_VERSION=24.23.0

FROM node:${NODE_VERSION}-bookworm-slim AS base

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/

FROM base AS build

RUN npm ci --workspace @translator/api --include-workspace-root

COPY tsconfig.base.json ./
COPY apps/api ./apps/api
COPY packages/shared ./packages/shared

RUN npm run build -w @translator/api

FROM base AS production-dependencies

RUN npm ci --omit=dev --workspace @translator/api --include-workspace-root=false

FROM node:${NODE_VERSION}-bookworm-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3333

COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=production-dependencies /app/apps/api ./apps/api
COPY --from=production-dependencies /app/packages/shared ./packages/shared
COPY --from=build /app/apps/api/dist ./apps/api/dist

USER node

EXPOSE 3333

CMD ["node", "apps/api/dist/server.js"]
