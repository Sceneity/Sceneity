# ── Stage 1: Base Environment ──
FROM node:20-bookworm-slim AS base
WORKDIR /app
COPY tsconfig.base.json ./
COPY shared/ ./shared/
COPY admin/package*.json ./admin/

# ── Stage 2: Development ──
FROM base AS development
WORKDIR /app/admin
RUN npm install
COPY admin/ ./
EXPOSE 5174
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5174"]

# ── Stage 3: Production Build ──
FROM base AS build
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
WORKDIR /app/admin
RUN npm ci
COPY admin/ ./
RUN npm run build

# ── Stage 4: Production Nginx Serving ──
FROM nginx:alpine AS production
COPY --from=build /app/admin/dist /usr/share/nginx/html
COPY admin/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget --quiet --tries=1 --spider http://localhost/nginx-health || exit 1

CMD ["nginx", "-g", "daemon off;"]
