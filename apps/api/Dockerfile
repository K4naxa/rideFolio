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
FROM base AS installer
WORKDIR /app
COPY --from=pruner /app/out/json/ .
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
# Install all dependencies (including internal packages)
RUN pnpm install --frozen-lockfile


# --- Stage 3: Build ---
FROM base AS builder
WORKDIR /app
COPY --from=installer /app/ .
COPY --from=pruner /app/out/full/ .
RUN pnpm --filter api exec prisma generate
RUN pnpm turbo build --filter=api...


# 4: Runner ( Final )
FROM base AS runner
WORKDIR /app

# Copy built API application
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json

# Copy built internal packages
COPY --from=builder /app/packages ./packages

# Copy workspace configuration
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml

# Copy Prisma files
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/prisma.config.ts ./apps/api/


# Set CI environment variable to prevent TTY-related issues
ENV CI=true

# Install only production dependencies
RUN pnpm install --prod --frozen-lockfile

EXPOSE 3000
CMD ["sh", "-c", "cd apps/api && pnpm exec prisma migrate deploy && node dist/src/main.js"]



# --- Stage 4: Install prod dependencies ---
#FROM base AS prod-deps
#WORKDIR /app
#COPY --from=pruner /app/out/json/ .
#RUN pnpm install --prod --shamefully-hoist --frozen-lockfile

# --- Production runtime ---
#FROM base AS production
#WORKDIR /app
#COPY --from=builder /app/apps/api/dist /app/dist
#COPY --from=builder /app/apps/api/prisma /app/prisma
#COPY --from=builder /app/apps/api/prisma.config.ts /app/
## Required to run npx prisma migrate deploy
#COPY --from=prod-deps /app/node_modules /app/node_modules
#EXPOSE 3000
#CMD ["sh", "-c", "pnpm dlx prisma migrate deploy && node dist/src/main"]

# RUN to build : docker buildx build --platform linux/arm64 -f apps/api/Dockerfile -t ghcr.io/k4naxa/ridefolio-api:latest --push .
