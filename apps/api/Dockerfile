FROM node:24-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install --global corepack@latest
RUN corepack enable


# --- Stage 1: Prune the monorepo ---
FROM base AS pruner
WORKDIR /app
RUN pnpm add -g turbo
COPY . .
RUN turbo prune api --docker

# --- Stage 2: Install dependencies ---
FROM base AS deps
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN pnpm install --frozen-lockfile

# --- Stage 3: Build ---
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/ .
COPY --from=pruner /app/out/full/ .
RUN pnpm run build --filter=api


# --- Stage 4: Install prod dependencies ---
FROM base AS prod-deps
WORKDIR /app
COPY --from=pruner /app/out/json/ .
RUN pnpm install --prod --frozen-lockfile

# --- Production runtime ---
FROM base AS production
WORKDIR /app
COPY --from=builder /app/apps/api/dist /app/dist
COPY --from=builder /app/apps/api/prisma /app/prisma
COPY --from=prod-deps /app/node_modules ./node_modules
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main"]

# RUN to build : docker buildx build --platform linux/arm64 -f apps/api/Dockerfile -t ghcr.io/k4naxa/ridefolio-api:latest --push .
