# Replai

**AI-Powered Omnichannel Customer Support Platform for Indian SMBs**

Replai receives customer queries via WhatsApp, Instagram, Email, and a web chat widget, processes them through an LLM with RAG-augmented knowledge, checks real-time inventory, and responds automatically. Low-confidence responses escalate to human agents.

## Tech Stack

- **Language**: TypeScript (full stack)
- **Monorepo**: Turborepo + pnpm workspaces
- **Backend**: Fastify + BullMQ + Socket.io
- **Database**: PostgreSQL 16 + pgvector
- **Queue/Cache**: Redis 7
- **Frontend**: Next.js 14 (App Router) + TailwindCSS
- **AI**: Anthropic Claude (primary) + OpenAI (fallback)
- **ORM**: Prisma

## Prerequisites

- **Node.js** >= 20.0.0
- **pnpm** >= 9.0.0
- **Docker** + Docker Compose

## Quick Start

```bash
# 1. Clone and install dependencies
git clone <repo-url>
cd replai
pnpm install

# 2. Set up environment variables
cp .env.example .env
# Edit .env with your API keys and configuration

# 3. Start infrastructure (PostgreSQL + Redis + Minio)
docker-compose up -d

# 4. Set up database
pnpm db:generate       # Generate Prisma client
pnpm db:migrate        # Run migrations
pnpm db:seed           # Seed development data

# 5. Start backend API (port 3001)
pnpm dev:api

# 6. Start dashboard (port 3000)
pnpm dev:dashboard

# 7. (Optional) Expose local API for WhatsApp webhooks
ngrok http 3001
```

## Project Structure

```
replai/
├── apps/
│   ├── api/              # Fastify backend API + BullMQ workers
│   ├── ai-engine/        # AI orchestration (intent, RAG, LLM, confidence)
│   └── dashboard/        # Next.js client dashboard (PWA)
├── packages/
│   ├── shared/           # Shared types, constants, utilities
│   ├── providers/        # Adapter pattern: provider interfaces + implementations
│   └── db/               # Prisma schema, migrations, seed
├── docs/                 # Architecture, API reference, deployment guide
├── docker-compose.yml    # Local dev infrastructure
└── turbo.json            # Turborepo pipeline config
```

## Architecture

See [docs/architecture.md](docs/architecture.md) for the full system architecture.

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start all apps in development mode |
| `pnpm dev:api` | Start only the backend API |
| `pnpm dev:dashboard` | Start only the dashboard |
| `pnpm build` | Build all packages and apps |
| `pnpm test` | Run all tests |
| `pnpm db:migrate` | Run Prisma migrations |
| `pnpm db:seed` | Seed development data |
| `pnpm db:studio` | Open Prisma Studio |

## License

Proprietary — All rights reserved.
