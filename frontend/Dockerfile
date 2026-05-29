# ── Stage 1: Build ────────────────────────────────────────────────────────────
# Uses pre-installed node_modules from the host (same offline strategy as
# backend/wheels/) — avoids npm registry access on restricted networks.
# Before the first build (or after adding packages): npm install
#
# node:22-slim (Debian/glibc) matches the host ABI so native addons in
# node_modules (e.g. @rolldown/binding-linux-x64-gnu) work without re-install.
# Alpine uses musl and would need a separate musl binary.
FROM node:22-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
# Copy pre-installed node_modules from the build context (offline install)
COPY node_modules ./node_modules

COPY . .

# VITE_API_URL is injected at build time — must be passed as --build-arg
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# ── Stage 2: Serve ────────────────────────────────────────────────────────────
FROM nginx:stable-alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ || exit 1
