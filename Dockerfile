# syntax=docker/dockerfile:1

# VietFam frontend (Next.js 15, App Router). Multi-stage build producing the
# standalone server bundle (requires `output: 'standalone'` in next.config.ts).
#
# IMPORTANT: NEXT_PUBLIC_* vars are inlined at BUILD time, not runtime. The
# public URLs of the Gramps Web API and the vietfam-social service must be
# passed as build args so they end up baked into the client bundle.
#   docker build \
#     --build-arg NEXT_PUBLIC_API_URL=https://gramps.example.com \
#     --build-arg NEXT_PUBLIC_SOCIAL_API_URL=https://social.example.com \
#     -t vietfam-web .

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Drop the `prepare` (husky install) lifecycle script: husky isn't a dependency
# and there's no .git in the build context, so it fails `npm ci` with exit 127.
# Editing the copied package.json only — the repo's file is untouched, and
# scripts aren't part of the lockfile sync check.
RUN npm pkg delete scripts.prepare && npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Baked into the client bundle at build time.
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_SOCIAL_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_SOCIAL_API_URL=$NEXT_PUBLIC_SOCIAL_API_URL

# Refuse to bake a silently-broken bundle: with no social URL the app serves
# fabricated demo data with no visible error (lib/api/social/index.ts falls
# back to the mock adapter). Compose always passes both args; this catches
# bare `docker build` invocations that forget them.
RUN test -n "$NEXT_PUBLIC_SOCIAL_API_URL" && test -n "$NEXT_PUBLIC_API_URL" || { \
      echo "ERROR: NEXT_PUBLIC_API_URL and NEXT_PUBLIC_SOCIAL_API_URL build args are required" >&2; exit 1; }
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Run as a non-root user.
RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

# Standalone output: server + minimal node_modules, plus static assets.
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
