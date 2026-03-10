# Deployment Guide

## Local Development

### Prerequisites
- Node.js >= 20.0.0
- pnpm >= 9.0.0
- Docker + Docker Compose

### Setup

```bash
# Clone and install
git clone <repo>
cd replai
pnpm install

# Copy environment variables
cp .env.example .env

# Start infrastructure
docker-compose up -d

# Setup database
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# Start API (port 3001)
pnpm dev:api

# Start Dashboard (port 3000)
pnpm dev:dashboard
```

### Testing WhatsApp Webhooks Locally

```bash
# Install ngrok
ngrok http 3001

# Configure the ngrok URL in Meta Developer Console:
# Webhook URL: https://<ngrok-id>.ngrok.io/webhooks/whatsapp
# Verify Token: (value from WHATSAPP_VERIFY_TOKEN in .env)
```

## Phase 1 Deployment (Railway/Render)

### Railway

1. Connect your GitHub repository
2. Create services: API, Dashboard, PostgreSQL, Redis
3. Set environment variables from `.env.example`
4. Enable pgvector extension on PostgreSQL
5. Set build commands:
   - API: `pnpm --filter api build`
   - Dashboard: `pnpm --filter dashboard build`

### Render

Similar setup — create a Web Service for API, Static Site for dashboard, and managed PostgreSQL + Redis instances.

## Phase 2 Deployment (AWS/GCP)

Architecture for production:
- **ECS/Cloud Run** for API containers
- **RDS PostgreSQL** with pgvector
- **ElastiCache Redis**
- **S3** for media storage
- **CloudFront** for dashboard CDN
- **CloudWatch/Cloud Logging** for monitoring
