# Subscriptly — production image (Coolify, dockerfile build pack)
# node:24 on Debian bookworm-slim: Prisma 7 needs Node 20.19+/22.12+/24+
# and glibc + OpenSSL for its engines (hence slim, not alpine).

FROM node:24-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Build-time placeholders: lib/env.ts validates env at import during
# `next build`. Coolify passes the real build-time envs as build ARGs;
# these defaults only keep the build green when they are absent.
# Real values are injected at runtime via container env.
ARG BETTER_AUTH_SECRET="0000000000000000000000000000000000000000000000000000000000000000"
ARG DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder"
ARG BETTER_AUTH_URL="https://subscriptly.fabwaseem.com"
ARG NEXT_PUBLIC_APP_URL="https://subscriptly.fabwaseem.com"
ENV BETTER_AUTH_SECRET=$BETTER_AUTH_SECRET \
    DATABASE_URL=$DATABASE_URL \
    BETTER_AUTH_URL=$BETTER_AUTH_URL \
    NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NODE_ENV=production
RUN npx prisma generate && npm run build

FROM node:24-bookworm-slim AS runner
WORKDIR /app
# curl is required at runtime by Coolify's in-container healthcheck.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
COPY package.json package-lock.json ./
# Full node_modules from the deps stage: the Prisma CLI (a devDependency)
# must be present at container start for `prisma migrate deploy`.
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/prisma.config.ts ./prisma.config.ts
COPY --from=build /app/next.config.ts ./next.config.ts
EXPOSE 3000
CMD npx prisma migrate deploy && npm run start
