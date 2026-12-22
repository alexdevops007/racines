FROM node:24-bookworm-slim AS web-build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/domain/package.json packages/domain/package.json
RUN npm ci --no-audit --no-fund
COPY apps/web apps/web
COPY packages/domain packages/domain
ENV NUXT_PUBLIC_DEMO_MODE=false
RUN npm run generate --workspace=@racines/web

FROM caddy:2-alpine AS web
COPY --from=web-build /app/apps/web/.output/public /srv
COPY infra/Caddyfile /etc/caddy/Caddyfile
EXPOSE 80 443

FROM node:24-bookworm-slim AS api
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/domain/package.json packages/domain/package.json
RUN npm ci --omit=dev --workspace=@racines/api --workspace=@racines/domain --include-workspace-root=false --no-audit --no-fund
COPY packages/domain packages/domain
COPY apps/api/src apps/api/src
RUN mkdir -p /app/.data/media && chown -R node:node /app/.data
ENV NODE_ENV=production PORT=4000 STORAGE_LOCAL_DIR=/app/.data/media
USER node
EXPOSE 4000
CMD ["node", "apps/api/src/server.js"]
