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
RUN DOCUVATE_WEB_BASE=/classic/ pnpm --filter "@docuvate/web..." build && WEB_NEXT_BASE=/ pnpm --filter @docuvate/web-next build

FROM nginx:alpine
RUN apk add --no-cache wget
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY apps/web/nginx-routes.conf /etc/nginx/docuvate-routes.conf
COPY apps/web/nginx-security-headers.conf /etc/nginx/docuvate-security-headers.conf
COPY THIRD_PARTY_MODELS.md THIRD_PARTY_NOTICES.md third-party-models.manifest.json /opt/docuvate/
# Docuvate (web-next) owns /. The classic app stays reachable under /classic/ (and for deep links
# such as invitations, password reset and connector setup) until its last screens are rebuilt.
# Its public files (error scenes, pdf worker, plugin logos) are referenced from the root.
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
COPY --from=build /app/apps/web/dist /usr/share/nginx/html/classic
COPY --from=build /app/apps/web-next/dist /usr/share/nginx/html
EXPOSE 80
