# Replai — System Architecture

## Overview

Replai is a multi-tenant, AI-powered customer support platform. This document describes the system architecture from Layer 1 (Channel Ingress) through Layer 6 (Frontend).

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Layer 6: Frontend                         │
│  ┌─────────────────┐  ┌──────────────────────────────────┐ │
│  │ Dashboard (PWA)  │  │ Management WhatsApp Bot          │ │
│  │ Next.js 14       │  │ (Different WhatsApp number)      │ │
│  └────────┬─────────┘  └──────────────┬──────────────────┘ │
├───────────┼───────────────────────────┼─────────────────────┤
│           │ Layer 2: API Gateway      │                     │
│  ┌────────▼───────────────────────────▼────────────────┐   │
│  │              Fastify API Server                      │   │
│  │  ┌──────────┐ ┌──────────┐ ┌────────┐ ┌─────────┐  │   │
│  │  │ Webhooks │ │   Auth   │ │  CRUD  │ │Analytics│  │   │
│  │  │ (WA/IG)  │ │  (OTP)   │ │  APIs  │ │  APIs   │  │   │
│  │  └────┬─────┘ └──────────┘ └────────┘ └─────────┘  │   │
│  │       │ Message Bus (BullMQ + Redis)                 │   │
│  │  ┌────▼─────────────────────────────────────────┐   │   │
│  │  │ Message Processor Worker                      │   │   │
│  │  │  normalize → classify → respond → send       │   │   │
│  │  └────┬─────────────────────────────────────────┘   │   │
│  └───────┤                                              │   │
├──────────┼──────────────────────────────────────────────┤   │
│          │ Layer 3: AI Orchestration Engine              │   │
│  ┌───────▼─────────────────────────────────────────┐   │   │
│  │  Intent Classifier → RAG Pipeline → LLM Router   │   │   │
│  │  Confidence Gate → Context Manager                │   │   │
│  └───────┬─────────────────────────────────────────┘   │   │
├──────────┼──────────────────────────────────────────────┤   │
│          │ Layer 4: Business Services (Provider Pattern) │   │
│  ┌───────▼──────────┐ ┌────────────────────────────┐   │   │
│  │ Inventory Provider│ │ Order/Customer Providers   │   │   │
│  │ (Adapter Pattern) │ │ (Adapter Pattern)          │   │   │
│  └───────┬──────────┘ └────────────┬───────────────┘   │   │
├──────────┼─────────────────────────┼────────────────────┤   │
│          │ Layer 5: Data & Storage │                     │   │
│  ┌───────▼─────────┐ ┌────────────▼────────┐          │   │
│  │  PostgreSQL 16   │ │     Redis 7         │          │   │
│  │  + pgvector      │ │  (Queues + Cache)   │          │   │
│  └─────────────────┘ └─────────────────────┘          │   │
└─────────────────────────────────────────────────────────┘
```

## Key Design Decisions

1. **Multi-tenancy via row-level isolation** — every table has `tenant_id`, every query is scoped
2. **Provider/Adapter pattern** — business data accessed via interfaces, enabling Phase 2 custom integrations
3. **Event-driven async pipeline** — webhooks ack fast, processing happens via BullMQ workers
4. **Confidence-gated AI** — every AI response scored 0-1, below threshold → auto-escalate
5. **Two-number architecture** — separate WhatsApp numbers for customer-facing and management bot
6. **Rolling context summaries** — avoid feeding full history to LLM (cost optimization)

## Data Flow: Customer Message → AI Response

See the message processing pipeline in `apps/api/src/queue/workers/message-processor.ts` for the full implementation.
