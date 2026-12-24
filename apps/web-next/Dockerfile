FROM node:24.22.2-alpine AS build
RUN corepack enable && corepack prepare pnpm@10.34.6 --activate
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY packages/contracts/package.json packages/contracts/
COPY packages/tokens/package.json packages/tokens/
COPY apps/web-next/package.json apps/web-next/
RUN pnpm install --frozen-lockfile=false --ignore-scripts --filter @docuvate/web-next...
COPY packages/contracts packages/contracts
COPY packages/tokens packages/tokens
COPY apps/web-next apps/web-next
RUN pnpm --filter "@docuvate/web-next..." build

FROM nginx:alpine
RUN apk add --no-cache wget
COPY apps/web-next/nginx.conf /etc/nginx/conf.d/default.conf
COPY apps/web-next/nginx-routes.conf /etc/nginx/docuvate-routes.conf
COPY apps/web-next/nginx-security-headers.conf /etc/nginx/docuvate-security-headers.conf
COPY THIRD_PARTY_MODELS.md THIRD_PARTY_NOTICES.md third-party-models.manifest.json /opt/docuvate/
COPY --from=build /app/apps/web-next/dist /usr/share/nginx/html
EXPOSE 80
