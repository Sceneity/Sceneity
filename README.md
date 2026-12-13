# Sceneity AI — Enterprise Generative AI Studio Platform

An end-to-end, multi-modal AI generation platform featuring video generation, image creation & editing, music & audio synthesis, AI characters, and multi-model chat. Powered by Node.js, React 19, Flutter, PostgreSQL (pgvector), and Redis.

---

## 🏛 Repository Architecture

This project is organized as a modular full-stack monorepo:

```
├── .github/              # CI/CD Workflows (Lint, Test, Docker Build & Deploy)
├── admin/                # React 19 + Vite Admin Management Dashboard
├── app/                  # Flutter Mobile & Desktop Cross-Platform Client
├── client/               # React 19 + Vite Main User AI Studio (SPA)
├── database/             # PostgreSQL DDL Schemas, pgvector Indices & Functions
│   ├── schema.sql        # Core Identity, Billing, AI Generations & Vector Embeddings
│   └── ai_music_schema.sql # Specialized Audio & Music Studio Schema
├── doc/                  # Technical Architecture, Deployment & Cost Documentation
├── server/               # Node.js 20 Express Backend API, Workers & Sockets
├── .env.docker.example   # Global Docker Compose Environment Template
├── docker-compose.yml    # Multi-container Production Orchestration
├── docker-compose.dev.yml# Local Development Orchestration (Live HMR)
└── DOCKER.md             # Comprehensive Containerization Guide
```

---

## 🛠 Technology Stack

- **Client & Admin**: React 19, Vite, Tailwind CSS, Lucide Icons, Canvas API, Socket.IO Client.
- **Mobile / Desktop**: Flutter (Dart) for Android, iOS, Windows, macOS.
- **Backend API**: Node.js 20, Express 5, BullMQ (Task Queues), FFmpeg, Sharp, Socket.IO.
- **Database & Vectors**: PostgreSQL 16 with `pgvector` extension for semantic search and embeddings.
- **Cache & Message Broker**: Redis 7 Alpine.
- **AI Integrations**: OpenAI, Google Gemini, DeepSeek, FAL.ai, ElevenLabs, Kling, Runway, Suno.
- **Payment Providers**: Stripe, Razorpay, PayPal.

---

## 🚀 Quick Deployment with Docker

### 1. Prerequisites
- Docker & Docker Compose (`>= v2.20`) installed on your host.
- Ports `80`, `443` (for web/SSL) or `5173`, `5174`, `8000` open.

### 2. Configure Environment
```bash
cp .env.docker.example .env
```
Update `.env` with your secure `JWT_SECRET`, database passwords, domain names, and external AI provider keys.

### 3. Build & Run
```bash
docker compose up --build -d
```

### 4. Service Endpoints
- **Client Web App**: `http://localhost:5173` (or your domain)
- **Admin Dashboard**: `http://localhost:5174` (or `admin.yourdomain.com`)
- **Backend API**: `http://localhost:8000` (or `api.yourdomain.com`)
- **API Health Check**: `http://localhost:8000/health`

For complete deployment architectures, SSL configuration, and alternative PaaS hosting, see [doc/deployment_guide.md](doc/deploy/deployment_guide.md) and [DOCKER.md](DOCKER.md).

---

## 📜 Repository Style & Commit Standards

### Git Branching Strategy
- `main`: Production-ready code deployed to live servers.
- `staging`: Pre-production release branch for QA and integration testing.
- `feature/<name>`: New feature work branch off `main` or `staging`.
- `fix/<name>`: Bug fix branches.

### Conventional Commits
All commits follow the [Conventional Commits](https://www.conventionalcommits.org/) format:
```
<type>(<scope>): <short description>

[optional body]
```
- **Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`.
- **Scopes**: `server`, `client`, `admin`, `app`, `db`, `docker`, `ci`.
- **Examples**:
  - `feat(server): add streaming chunk handler for Gemini 3.8`
  - `fix(client): resolve canvas undo stack overflow on resize`
  - `chore(docker): upgrade base postgres image to pg16-vector`
