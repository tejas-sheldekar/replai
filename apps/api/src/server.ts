/**
 * Replai API Server — Fastify Bootstrap
 *
 * This is the main entry point for the backend API. It:
 * 1. Validates environment variables at startup (crashes if invalid)
 * 2. Sets up Fastify with CORS, JWT, rate limiting
 * 3. Registers all route plugins (webhooks, conversations, inventory, etc.)
 * 4. Starts BullMQ workers for async message processing
 * 5. Sets up Socket.io for dashboard real-time updates
 * 6. Handles graceful shutdown
 */

import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { EnvSchema } from '@replai/shared';
import { prisma } from '@replai/db';
import { ProviderRegistry } from '@replai/providers';

// Route imports
import { webhookRoutes } from './routes/webhooks/whatsapp';
import { instagramWebhookRoutes } from './routes/webhooks/instagram';
import { emailWebhookRoutes } from './routes/webhooks/email';
import { conversationRoutes } from './routes/conversations';
import { inventoryRoutes } from './routes/inventory';
import { analyticsRoutes } from './routes/analytics';
import { tenantRoutes } from './routes/tenants';
import { authRoutes } from './routes/auth';

// Queue & Workers
import { setupQueues, closeQueues } from './queue/queues';
import { startWorkers } from './queue/workers/message-processor';

// WebSocket
import { setupWebSocket } from './websocket/realtime';

// ---------------------------------------------------------------------------
// Environment Validation — crash early if config is wrong
// ---------------------------------------------------------------------------

const envResult = EnvSchema.safeParse(process.env);
if (!envResult.success) {
  console.error('❌ Invalid environment variables:');
  console.error(envResult.error.format());
  process.exit(1);
}
const env = envResult.data;


// ---------------------------------------------------------------------------
// Server Setup
// ---------------------------------------------------------------------------

async function buildServer() {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      ...(env.NODE_ENV === 'development'
        ? { transport: { target: 'pino-pretty', options: { colorize: true } } }
        : {}),
    },
  });

  // CORS
  await app.register(cors, {
    origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
    credentials: true,
  });

  // Rate limiting
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // Decorate with shared services
  const providerRegistry = new ProviderRegistry(prisma);
  app.decorate('prisma', prisma);
  app.decorate('providerRegistry', providerRegistry);
  app.decorate('env', env);

  // ---------------------------------------------------------------------------
  // Register Routes
  // ---------------------------------------------------------------------------

  // Public webhook endpoints (no auth required, verified by signature)
  await app.register(webhookRoutes, { prefix: '/webhooks/whatsapp' });
  await app.register(instagramWebhookRoutes, { prefix: '/webhooks/instagram' });
  await app.register(emailWebhookRoutes, { prefix: '/webhooks/email' });

  // Auth routes (public)
  await app.register(authRoutes, { prefix: '/auth' });

  // Protected routes (JWT auth + tenant scoping)
  await app.register(conversationRoutes, { prefix: '/conversations' });
  await app.register(inventoryRoutes, { prefix: '/inventory' });
  await app.register(analyticsRoutes, { prefix: '/analytics' });
  await app.register(tenantRoutes, { prefix: '/tenants' });

  // Health check
  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  return app;
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

async function start() {
  let app: Awaited<ReturnType<typeof buildServer>> | undefined;
  try {
    app = await buildServer();

    // Setup message queues
    setupQueues(env.REDIS_URL);

    // Start background workers
    startWorkers(env.REDIS_URL, prisma, app.providerRegistry);

    // Setup WebSocket for real-time dashboard updates
    setupWebSocket(app.server);

    // Start listening
    await app.listen({ port: env.PORT, host: '0.0.0.0' });

    app.log.info(`🚀 Replai API running on port ${env.PORT}`);
    app.log.info(`📋 Health check: http://localhost:${env.PORT}/health`);

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      app!.log.info(`${signal} received, shutting down gracefully...`);
      await app!.close();
      await closeQueues();
      await prisma.$disconnect();
      app!.log.info('Shutdown complete');
      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();



// ---------------------------------------------------------------------------
// Fastify Type Declarations
// ---------------------------------------------------------------------------

declare module 'fastify' {
  interface FastifyInstance {
    prisma: typeof prisma;
    providerRegistry: ProviderRegistry;
    env: typeof env;
  }
}
