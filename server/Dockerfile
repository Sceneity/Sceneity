# ── Stage 1: Base Environment with System Dependencies ──
FROM node:20-bookworm-slim AS base

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    curl \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# ── Stage 2: Development ──
FROM base AS development
ENV NODE_ENV=development
COPY tsconfig.base.json ./
COPY shared/package*.json ./shared/
COPY server/package*.json ./server/
WORKDIR /app/server
RUN npm install
COPY shared/ /app/shared/
COPY server/ /app/server/
RUN mkdir -p uploads public
EXPOSE 8000
CMD ["npm", "run", "dev"]

# ── Stage 3: Build TypeScript & Production Dependencies ──
FROM base AS build
COPY tsconfig.base.json ./
COPY shared/ ./shared/
COPY server/package*.json ./server/
WORKDIR /app/shared
RUN npm ci || npm install
RUN npm run build
WORKDIR /app/server
RUN npm ci
COPY server/ ./
RUN npm run build

FROM base AS dependencies
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev

# ── Stage 4: Production Runtime ──
FROM node:20-bookworm-slim AS production

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/server

ENV NODE_ENV=production \
    PORT=8000

COPY --from=dependencies /app/server/node_modules ./node_modules
COPY --from=build /app/server/package*.json ./
COPY --from=build /app/server/dist ./dist
COPY --from=build /app/shared/dist /app/shared/dist
COPY --from=build /app/shared/package.json /app/shared/package.json

# Ensure storage directories exist and have proper permissions
RUN mkdir -p uploads public && chown -R node:node /app

USER node

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -f http://localhost:8000/health || exit 1

CMD ["node", "dist/server.js"]
