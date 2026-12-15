FROM node:24.24.0-alpine AS build
ARG VITE_API_URL=/api
ARG VITE_DOCUVATE_BUILD_SHA=dev
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_DOCUVATE_BUILD_SHA=$VITE_DOCUVATE_BUILD_SHA
RUN corepack enable && corepack prepare pnpm@10.34.6 --activate
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/contracts/package.json packages/contracts/
COPY packages/tokens/package.json packages/tokens/
COPY packages/ui-catalog/package.json packages/ui-catalog/
COPY apps/web/package.json apps/web/
COPY apps/web-next/package.json apps/web-next/
RUN pnpm install --frozen-lockfile=false --ignore-scripts --filter @docuvate/web... --filter @docuvate/web-next
COPY packages/contracts packages/contracts
COPY packages/tokens packages/tokens
COPY packages/ui-catalog packages/ui-catalog
COPY apps/web apps/web
COPY apps/web-next apps/web-next
COPY docs/connectors-oauth-setup.md docs/connectors-oauth-setup.de.md docs/
RUN pnpm --filter "@docuvate/web..." build && pnpm --filter @docuvate/web-next build

FROM nginx:alpine
RUN apk add --no-cache wget
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY THIRD_PARTY_MODELS.md THIRD_PARTY_NOTICES.md third-party-models.manifest.json /opt/docuvate/
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
# Docuvate Next (rebuild) preview at /next/ until it replaces the current app.
COPY --from=build /app/apps/web-next/dist /usr/share/nginx/html/next
EXPOSE 80
