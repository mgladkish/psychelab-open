# syntax=docker/dockerfile:1.7@sha256:a57df69d0ea827fb7266491f2813635de6f17269be881f696fbfdf2d83dda33e

FROM node:24.18.0-bookworm-slim@sha256:6f7b03f7c2c8e2e784dcf9295400527b9b1270fd37b7e9a7285cf83b6951452d AS node-base
# The digest pin freezes the Debian layer; apply the distribution's security
# updates so scanners do not fail on OS packages fixed after the image was cut
# (e.g. libpcre2-8-0 CVE-2026-86145/89157/89161).
RUN apt-get update \
 && apt-get upgrade -y --no-install-recommends \
 && apt-get clean \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM node-base AS dependencies
COPY package.json package-lock.json ./
RUN npm ci

FROM node-base AS builder
ENV NODE_ENV=production APP_ENV=public-demo
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node-base AS runner
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# Production runtime is Next.js standalone (`node server.js` only). Remove the
# unused npm toolchain so scanners do not fail on npm-bundled transitive CVEs.
RUN rm -rf \
      /usr/local/lib/node_modules/npm \
      /usr/local/lib/node_modules/corepack \
      /usr/local/bin/npm \
      /usr/local/bin/npx \
      /usr/local/bin/corepack
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health/live').then((response) => { if (!response.ok) process.exit(1); }).catch(() => process.exit(1))"]
CMD ["node", "server.js"]

FROM postgres:18.1-bookworm@sha256:cc9f4143a8d2fa8cf3749d0cb4d26ecf2d53a77a2ac807e9ebd67ae22426221a AS operations
COPY --from=node-base /usr/local/ /usr/local/
WORKDIR /app
ENV PATH=/app/node_modules/.bin:/usr/local/bin:/usr/bin:/bin \
    NEXT_TELEMETRY_DISABLED=1
RUN install -d -o postgres -g postgres /app /backups
COPY --from=dependencies --chown=postgres:postgres /app/node_modules ./node_modules
COPY --chown=postgres:postgres package.json package-lock.json tsconfig.json drizzle.config.ts ./
COPY --chown=postgres:postgres drizzle ./drizzle
COPY --chown=postgres:postgres scripts ./scripts
COPY --chown=postgres:postgres src ./src
USER postgres
STOPSIGNAL SIGTERM
CMD ["npm", "run", "db:preflight"]
