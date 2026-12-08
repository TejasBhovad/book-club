# One Dockerfile, three targets:
#   api   – the Express API (docker compose)
#   web   – the built React app behind nginx, proxying /api (docker compose)
#   app   – the API serving the built web app on one port (Render and other single-service hosts; the default)

FROM node:24-alpine AS base
WORKDIR /app
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH \
    # Tests use mongodb-memory-server; images never run tests, so skip its 600 MB binary download.
    MONGOMS_DISABLE_POSTINSTALL=1 \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN pnpm install --frozen-lockfile

FROM deps AS source
COPY . .

FROM source AS web-build
RUN pnpm --filter web build

FROM source AS api
ENV NODE_ENV=production PORT=4000
EXPOSE 4000
CMD ["pnpm", "--filter", "api", "start"]

FROM nginx:1.29-alpine AS web
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web-build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80

FROM source AS app
COPY --from=web-build /app/apps/web/dist /app/apps/web/dist
ENV NODE_ENV=production PORT=4000
EXPOSE 4000
CMD ["pnpm", "--filter", "api", "start"]
