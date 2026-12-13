# Use the same glibc-linked Node executable for build and production.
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

# The official Node tarball is separate from the Wolfi package database.
# Retain its license, executable checksum and bundled library versions.
FROM base AS node-runtime
RUN mkdir /node-docs \
  && cp /usr/local/LICENSE /node-docs/LICENSE \
  && sha256sum /usr/local/bin/node > /node-docs/node.sha256 \
  && node -p 'JSON.stringify(process.versions, null, 2)' > /node-docs/versions.json

FROM cgr.dev/chainguard/glibc-dynamic:latest@sha256:919b768a3ae235c639044797d63c217ccc268d0e4555d706610cd7cc76980db9 AS runner
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node
COPY --from=node-runtime /node-docs/ /usr/local/share/doc/node/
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

USER 65532:65532
EXPOSE 3000
# Use an HTTP probe for /api/health in this shell-free image.
ENTRYPOINT ["/usr/local/bin/node"]
CMD ["server.js"]

