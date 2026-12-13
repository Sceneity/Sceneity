# ── Stage 1: Base Environment ──
FROM node:20-bookworm-slim AS base
WORKDIR /app
COPY tsconfig.base.json ./
COPY shared/ ./shared/
COPY client/package*.json ./client/

# ── Stage 2: Development ──
FROM base AS development
WORKDIR /app/client
RUN npm install
COPY client/ ./
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]

# ── Stage 3: Production Build ──
FROM base AS build
ARG VITE_API_BASE=/api
ENV VITE_API_BASE=$VITE_API_BASE
WORKDIR /app/client
RUN npm ci
COPY client/ ./
RUN npm run build

# ── Stage 4: Production Nginx Serving ──
FROM nginx:alpine AS production
COPY --from=build /app/client/dist /usr/share/nginx/html
COPY client/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget --quiet --tries=1 --spider http://localhost/nginx-health || exit 1

CMD ["nginx", "-g", "daemon off;"]
