# Builder uses Debian Trixie (glibc) so Prisma engines match the distroless Debian 13 runtime.
FROM node:22-trixie-slim@sha256:8aab0e10f343ab58893adc2250a47ec2bd1d3bf0d255e2d971a3045abbaea4e1 AS base
WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

FROM base AS deps
COPY package.json package-lock.json ./
COPY packages/payroll-calc/package.json ./packages/payroll-calc/
COPY vendor ./vendor
COPY scripts/patch-vendored-npm-brace.mjs ./scripts/patch-vendored-npm-brace.mjs
COPY prisma ./prisma
COPY prisma.config.ts ./prisma.config.ts
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 \
    DOCKER_BUILD=1
# The build script generates the Prisma client before Next traces runtime files.
RUN npm run build

# Distroless: no shell or package manager; nonroot UID/GID 65532
FROM gcr.io/distroless/nodejs22-debian13:nonroot@sha256:985b7a195968208e02e7af9713e0941b395b71a0cc861f218991076a73a28533 AS runner
WORKDIR /app
# Do not bake ALLOW_HS256_IN_PRODUCTION here — production must use JWT_ISSUER_MODE=jwks|oidc
# unless an orchestrator explicitly injects break-glass at deploy time.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

COPY --from=builder --chown=65532:65532 /app/public ./public
# The standalone trace includes Prisma's runtime and PostgreSQL query compiler.
# Keep the CLI, development server and Studio out of the runtime image.
COPY --from=builder --chown=65532:65532 /app/.next/standalone ./
COPY --from=builder --chown=65532:65532 /app/.next/static ./.next/static

EXPOSE 3000
# Distroless has no shell; orchestrators should HTTP-probe /api/health.
CMD ["server.js"]

