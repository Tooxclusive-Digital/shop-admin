# syntax=docker/dockerfile:1

# Admin as a standalone Next.js server, for any container host (ECS,
# Cloud Run, Fly, a VPS).
#
#   docker build -t salescenta-admin \
#     --build-arg NEXT_PUBLIC_BACKEND_URL=https://api.example.com \
#     ...one --build-arg per NEXT_PUBLIC_ variable below... .
#   docker run -p 3000:3000 --env-file .env.production salescenta-admin
#
# NEXT_PUBLIC_ variables are written into the browser bundle when the app
# builds, so they are build args. Everything else (NEXTAUTH_URL,
# NEXTAUTH_SECRET, API_URL, ...) is read when the server runs and goes in
# as ordinary environment variables.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_BACKEND_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_PUSHER_APP_KEY
ARG NEXT_PUBLIC_PUSHER_CLUSTER
ARG NEXT_PUBLIC_PUBLIC_INVOICE_BASE_URL
ARG NEXT_PUBLIC_APPLE_SERVICES_ID
ARG NEXT_PUBLIC_APPLE_REDIRECT_URI
# "true" only on the demo service (demo.salescenta.com).
ARG NEXT_PUBLIC_DEMO

# Same memory ceiling as CI; the build runs out at Node's default.
ENV NODE_OPTIONS=--max-old-space-size=6144 \
    NEXT_TELEMETRY_DISABLED=1 \
    NEXT_OUTPUT=standalone
RUN npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
# HOSTNAME=0.0.0.0 so the server listens outside the container, not
# only on its own loopback. Hosts that assign a port set PORT.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

# The standalone server leaves static assets and public/ for the host to
# serve; copied in here, the Node server serves them itself.
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public

USER node
EXPOSE 3000
CMD ["node", "server.js"]
