# Docker Implementation Guide for Sceneity AI

This repository is fully containerized with Docker and Docker Compose, supporting both **Production (optimized multi-stage builds + Nginx reverse proxy)** and **Development (live code mounting + hot module reload)** environments.

---

## Architecture Overview

```
                      ┌──────────────────────────────────────┐
                      │            Docker Network            │
                      │          (sceneity-network)          │
                      └──────────────────┬───────────────────┘
                                         │
        ┌───────────────────┬────────────┴───────┬───────────────────┐
        │                   │                    │                   │
        ▼                   ▼                    ▼                   ▼
┌───────────────┐   ┌───────────────┐    ┌───────────────┐   ┌───────────────┐
│ sceneity-     │   │ sceneity-     │    │ sceneity-     │   │ sceneity-     │
│ client        │   │ admin         │    │ server        │   │ postgres      │
│ (React+Nginx) │   │ (React+Nginx) │    │ (Node.js API) │   │ (pgvector:16) │
│ Port: 5173    │   │ Port: 5174    │    │ Port: 8000    │   │ Port: 5432    │
└───────┬───────┘   └───────┬───────┘    └───────┬───────┘   └───────┬───────┘
        │                   │                    │                   │
        │ Proxies /api      │ Proxies /api       │                   │
        └───────────────────┴───────────────────►│◄──────────────────┘
                                                 │   Stores data
                                                 ▼
                                         ┌───────────────┐
                                         │ sceneity-     │
                                         │ redis         │
                                         │ (BullMQ/Cache)│
                                         │ Port: 6379    │
                                         └───────────────┘
```

| Service | Technology | Internal Port | Host Port | Purpose |
|---|---|---|---|---|
| **`postgres`** | `pgvector/pgvector:pg16` | 5432 | `5432` | Relational DB + Vector Embeddings |
| **`redis`** | `redis:7-alpine` | 6379 | `6379` | BullMQ worker queues & caching |
| **`server`** | Node.js 20 (Express 5, FFmpeg, Sharp) | 8000 | `8000` | Backend API, Socket.IO & Workers |
| **`client`** | React 19 + Vite (Nginx in prod) | 80 (prod) / 5173 (dev) | `5173` | Main AI Studio Web Application |
| **`admin`** | React 19 + Vite (Nginx in prod) | 80 (prod) / 5174 (dev) | `5174` | Admin Management Dashboard |

---

## 1. Prerequisites

1. Ensure **Docker Desktop** is installed and running:
   - On Windows, start **Docker Desktop** from the Start menu or system tray.
   - Verify Docker CLI responds:
     ```bash
     docker compose version
     docker ps
     ```

---

## 2. Quick Start (Production Mode)

1. **Configure Environment Variables**:
   Copy the example Docker environment file:
   ```bash
   cp .env.docker.example .env
   ```
   *(Or on Windows PowerShell)*:
   ```powershell
   Copy-Item .env.docker.example .env
   ```

   Customize secrets in `.env` if desired (API keys, JWT secret, database credentials).

2. **Build and Start All Containers**:
   ```bash
   docker compose up --build -d
   ```

3. **Access Your Applications**:
   - **Client Studio Web App**: [http://localhost:5173](http://localhost:5173)
   - **Admin Dashboard**: [http://localhost:5174](http://localhost:5174)
   - **Backend API & Health Check**: [http://localhost:8000/health](http://localhost:8000/health)
   - **PostgreSQL Database**: `localhost:5432`
   - **Redis Instance**: `localhost:6379`

4. **Verify Container Health**:
   ```bash
   docker compose ps
   ```

---

## 3. Local Development Mode (Live Hot Reload)

In development mode:
- Code edits in `client/` and `admin/` instantly hot-reload via Vite HMR.
- Code edits in `server/` instantly reload via `nodemon`.
- `node_modules` inside containers remain isolated from the host.

Run:
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

To run in the background (detached):
```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d
```

---

## 4. Database Initialization & Management

### Automated Schema Bootstrap
When `postgres` container starts for the first time, Docker automatically mounts and executes:
1. `database/schema.sql` (Creates extensions, tables, enum types, vector support)
2. `database/ai_music_schema.sql` (Creates songs, playlists, music favorites schema)

### Running Database Commands Inside Container
Open interactive `psql`:
```bash
docker compose exec postgres psql -U postgres -d sceneity
```

Run schema queries or inspection:
```bash
docker compose exec postgres psql -U postgres -d sceneity -c "\dt"
```

Create a backup dump:
```bash
docker compose exec -T postgres pg_dump -U postgres sceneity > backup.sql
```

Restore a backup:
```bash
docker compose exec -i postgres psql -U postgres -d sceneity < backup.sql
```

---

## 5. Persistent Volumes

Data is preserved across container restarts in named Docker volumes:
- `postgres_data`: Database tables and indices.
- `redis_data`: Cache and BullMQ queues.
- `server_uploads`: Uploaded media files (`/app/uploads`).

To wipe all data for a completely fresh install:
```bash
docker compose down -v
```

---

## 6. Common Operations & Troubleshooting

### View Service Logs
```bash
# All logs
docker compose logs -f

# Specific service logs
docker compose logs -f server
docker compose logs -f client
docker compose logs -f postgres
```

### Restart a Specific Service
```bash
docker compose restart server
```

### Rebuild a Specific Service
```bash
docker compose build server
docker compose up -d server
```

### Stop All Containers
```bash
docker compose down
```

### Troubleshooting: "Port already in use"
If port `5432`, `6379`, `8000`, `5173`, or `5174` is occupied by a local process:
- Stop local services (e.g. local PostgreSQL / Redis / Node process):
  ```powershell
  # Windows PowerShell
  Get-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess | Stop-Process -Force
  ```
- Or override host ports in `.env`:
  ```ini
  SERVER_PORT=8001
  POSTGRES_PORT=5433
  REDIS_PORT=6380
  CLIENT_PORT=3000
  ADMIN_PORT=3001
  ```
