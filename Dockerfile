# syntax=docker/dockerfile:1

# ---------- base ----------
FROM node:20-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# Prisma needs OpenSSL at build- and run-time.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# ---------- deps (all deps + generated Prisma client, Linux engine) ----------
FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
# `npm ci` runs the postinstall `prisma generate`, so the client is built here.
RUN npm ci

# ---------- dev ----------
FROM base AS dev
ENV NODE_ENV=development
# Poll the filesystem so hot-reload works across the Windows ↔ Linux bind mount.
ENV WATCHPACK_POLLING=true
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
# docker-compose overrides this (push + seed + dev). Fallback for plain runs:
CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0", "-p", "3000"]

# ---------- migrator (one-shot: apply migrations + seed base data) ----------
# Run as a short-lived job before the app starts. Has the Prisma CLI + tsx
# (devDeps from `deps`) and the full source, so it can run migrate deploy + seed.
FROM base AS migrator
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed"]

# ---------- builder (production build) ----------
FROM base AS builder
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate && npm run build

# ---------- runner (production, standalone) ----------
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
RUN useradd -m nextjs
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
# Prisma query engine isn't always traced into the standalone bundle — copy it.
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/prisma ./prisma
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
