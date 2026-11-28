ARG NODE_IMAGE=node:26.13.1-bookworm-slim
FROM ${NODE_IMAGE} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS dependencies
COPY package.json package-lock.json ./
COPY apps/web/package.json ./apps/web/package.json
COPY apps/api/package.json ./apps/api/package.json
RUN --mount=type=cache,id=ticketing-npm,target=/root/.npm \
    npm ci --prefer-offline --no-audit --no-fund

FROM dependencies AS web-builder
COPY apps/web ./apps/web
ARG API_URL=http://api:3001
ENV API_URL=$API_URL
RUN npm run build --workspace=@ticketing/web

FROM dependencies AS api-builder
COPY apps/api ./apps/api
RUN npm run build --workspace=@ticketing/api

FROM base AS api
ENV NODE_ENV=production API_PORT=3001

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json

RUN --mount=type=cache,id=ticketing-npm,target=/root/.npm \
    npm ci --omit=dev --workspace=@ticketing/api --prefer-offline --no-audit --no-fund

COPY --from=api-builder --chown=node:node /app/apps/api/dist ./apps/api/dist
USER node
EXPOSE 3001
CMD ["node", "apps/api/dist/main.js"]

FROM base AS web
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=web-builder --chown=node:node /app/apps/web/.next/standalone ./
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
