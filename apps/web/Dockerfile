ARG NODE_VERSION=24.23.0

FROM node:${NODE_VERSION}-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/shared/package.json ./packages/shared/

RUN npm ci --workspace @translator/web --include-workspace-root

COPY tsconfig.base.json ./
COPY apps/web ./apps/web
COPY packages/shared ./packages/shared

ARG VITE_API_URL=http://localhost:3333
ARG VITE_MAX_TEXT_LENGTH=1500

ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_MAX_TEXT_LENGTH=${VITE_MAX_TEXT_LENGTH}

RUN npm run build -w @translator/web

FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime

COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/apps/web/dist /usr/share/nginx/html

EXPOSE 8080
