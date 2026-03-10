/**
 * Message Processor Worker — FULLY WIRED
 *
 * THE CRITICAL PATH: This worker processes every inbound customer message.
 *
 * Pipeline:
 * 1. Load tenant config + AI settings
 * 2. Find or create conversation record
 * 3. Save customer message to DB
 * 4. Check conversation mode (agent/assist → skip AI)
 * 5. Run AI Orchestrator:
 *    a. Intent classification
 *    b. Intent-specific actions (inventory lookup, order check, RAG)
 *    c. LLM response generation
 *    d. Confidence gate
 * 6. Save AI response to DB
 * 7. Send via channel adapter (WhatsApp, Instagram, Email)
 * 8. If escalation triggered: create escalation record + notify agents
 * 9. Update conversation context + webhook log
 * 10. Emit WebSocket event for dashboard real-time update
 */

import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import type { PrismaClient } from '@prisma/client';
import type { ProviderRegistry } from '@replai/providers';
import { AiOrchestrator } from '@replai/ai-engine';
import type { MessageProcessingJob } from '../jobs';
import { QUEUE_NAMES, getEscalationQueue } from '../queues';
import { emitNewMessage, emitEscalation } from '../../websocket/realtime';

/**
 * Build the AI orchestrator lazily (avoids circular imports with server.ts).
 * The orchestrator is created once per worker instance.
 */
function createOrchestrator(prisma: PrismaClient, providerRegistry: ProviderRegistry) {
  return new AiOrchestrator({
    prisma,
    inventoryProvider: providerRegistry.resolveInventoryProvider(),
    orderProvider: providerRegistry.resolveOrderProvider(),
    anthropicApiKey: process.env.ANTHROPIC_API_KEY,
    openaiApiKey: process.env.OPENAI_API_KEY,
    defaultModel: process.env.DEFAULT_MODEL ?? 'claude-sonnet-4-20250514',
    intentModel: process.env.INTENT_MODEL ?? 'claude-haiku-4-20250514',
    fallbackModel: process.env.FALLBACK_MODEL ?? 'gpt-4o-mini',
  });
}

/**
 * Start the message processing worker.
 * Runs in the same process as the API server (Phase 1).
 * Can be split into a separate worker process for horizontal scaling later.
 */
export function startWorkers(
  redisUrl: string,
  prisma: PrismaClient,
  providerRegistry: ProviderRegistry,
) {
  const connection = new IORedis(redisUrl, {
    maxRetriesPerRequest: null,
  });

  // Lazy-create orchestrator on first job
  let orchestrator: Awaited<ReturnType<typeof createOrchestrator>> | null = null;

  const worker = new Worker<MessageProcessingJob>(
    QUEUE_NAMES.MESSAGE_PROCESSING,
    async (job) => {
      const { tenantId, normalizedMessage, channel } = job.data;

      console.log(
        `📨 [Job ${job.id}] Processing ${channel} message for tenant ${tenantId}: ` +
        `"${normalizedMessage.messageText?.substring(0, 60)}..."`,
      );

      // -------------------------------------------------------------------------
      // Step 1: Load tenant config
      // -------------------------------------------------------------------------
      const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
      if (!tenant) throw new Error(`Tenant ${tenantId} not found`);

      const aiConfig = tenant.aiConfig as import('@replai/shared').TenantAiConfig;

      // -------------------------------------------------------------------------
      // Step 2: Find or create conversation
      // -------------------------------------------------------------------------
      let conversation = await prisma.conversation.findFirst({
        where: {
          tenantId,
          customerPhone: normalizedMessage.senderPhone,
          status: { in: ['active', 'escalated'] },
        },
        orderBy: { lastMessageAt: 'desc' },
      });

      const isNewConversation = !conversation;

      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: {
            tenantId,
            customerPhone: normalizedMessage.senderPhone,
            customerName: normalizedMessage.senderName ?? null,
            channel,
            mode: 'ai',
            status: 'active',
          },
        });
        console.log(`  → New conversation created: ${conversation.id}`);
      }

      // -------------------------------------------------------------------------
      // Step 3: Save the customer message
      // -------------------------------------------------------------------------
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          tenantId,
          senderType: 'customer',
          content: normalizedMessage.messageText ?? null,
          mediaUrl: normalizedMessage.mediaUrl ?? null,
          mediaType: normalizedMessage.mediaType ?? null,
          messageType: normalizedMessage.messageType,
          externalMessageId: normalizedMessage.externalMessageId,
        },
      });

      // Update conversation stats
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageAt: new Date(),
          messageCount: { increment: 1 },
          customerName: normalizedMessage.senderName ?? conversation.customerName,
        },
      });

      // Emit to dashboard (new customer message)
      emitNewMessage(conversation.id, tenantId, {
        conversationId: conversation.id,
        senderType: 'customer',
        content: normalizedMessage.messageText,
        channel,
      });

      // -------------------------------------------------------------------------
      // Step 4: Check conversation mode
      // -------------------------------------------------------------------------
      if (conversation.mode === 'agent') {
        // Human has taken over — just notify dashboard, no AI response
        console.log(`  → AGENT mode: notifying dashboard, skipping AI`);
        await markWebhookProcessed(prisma, channel, normalizedMessage.externalMessageId);
        return;
      }

      if (conversation.mode === 'assist') {
        // AI suggests but doesn't send — generate suggestion for agent
        console.log(`  → ASSIST mode: generating AI suggestion (not sending)`);
        // TODO: Run AI suggestion and emit to dashboard via WebSocket for agent to approve
        await markWebhookProcessed(prisma, channel, normalizedMessage.externalMessageId);
        return;
      }

      // -------------------------------------------------------------------------
      // Step 5: AI Processing
      // -------------------------------------------------------------------------
      console.log(`  → AI mode: running orchestrator...`);

      // Lazy-init orchestrator (only when we actually need AI)
      if (!orchestrator) {
        orchestrator = await createOrchestrator(prisma, providerRegistry);
      }

      const aiResponse = await orchestrator.processMessage(
        tenantId,
        conversation.id,
        normalizedMessage,
        aiConfig,
      );

      console.log(
        `  → AI response: confidence=${aiResponse.confidence.toFixed(2)}, ` +
        `escalate=${aiResponse.shouldEscalate}, intent=${aiResponse.intent}`,
      );

      // -------------------------------------------------------------------------
      // Step 6: Save AI response message to DB
      // -------------------------------------------------------------------------
      if (!aiResponse.shouldEscalate) {
        await prisma.message.create({
          data: {
            conversationId: conversation.id,
            tenantId,
            senderType: 'ai',
            content: aiResponse.responseText,
            messageType: 'text',
            aiIntent: aiResponse.intent,
            aiConfidence: aiResponse.confidence,
            tokensUsed: aiResponse.tokensUsed,
          },
        });

        // Update conversation avg confidence
        await prisma.conversation.update({
          where: { id: conversation.id },
          data: {
            lastMessageAt: new Date(),
            messageCount: { increment: 1 },
          },
        });
      }

      // -------------------------------------------------------------------------
      // Step 7: Escalation path
      // -------------------------------------------------------------------------
      if (aiResponse.shouldEscalate) {
        console.log(`  → Escalating: ${aiResponse.escalationReason}`);

        // Create escalation record
        const escalation = await prisma.escalation.create({
          data: {
            tenantId,
            conversationId: conversation.id,
            reason: aiResponse.escalationReason ?? 'low_confidence',
            aiConfidenceAtEscalation: aiResponse.confidence,
            status: 'pending',
          },
        });

        // Update conversation status
        await prisma.conversation.update({
          where: { id: conversation.id },
          data: { status: 'escalated' },
        });

        // Save the AI "bridging" response (e.g. "Connecting you to our team...")
        await prisma.message.create({
          data: {
            conversationId: conversation.id,
            tenantId,
            senderType: 'ai',
            content: aiResponse.responseText,
            messageType: 'text',
            aiIntent: aiResponse.intent,
            aiConfidence: aiResponse.confidence,
          },
        });

        // Enqueue escalation notification
        await getEscalationQueue().add('notify-escalation', {
          tenantId,
          conversationId: conversation.id,
          reason: aiResponse.escalationReason ?? 'low_confidence',
          aiConfidence: aiResponse.confidence,
        }, { attempts: 3, backoff: { type: 'exponential', delay: 2000 } });

        // Emit escalation alert to dashboard
        emitEscalation(tenantId, { id: escalation.id, conversationId: conversation.id });

        // Send bridging message to customer via channel
        await sendChannelMessage(
          providerRegistry,
          prisma,
          tenantId,
          channel,
          normalizedMessage.senderPhone,
          aiResponse.responseText,
        );

        await markWebhookProcessed(prisma, channel, normalizedMessage.externalMessageId);
        console.log(`  ✅ Escalated conversation ${conversation.id}`);
        return;
      }

      // -------------------------------------------------------------------------
      // Step 8: Send AI response via channel adapter
      // -------------------------------------------------------------------------
      const sendResult = await sendChannelMessage(
        providerRegistry,
        prisma,
        tenantId,
        channel,
        normalizedMessage.senderPhone,
        aiResponse.responseText,
      );

      if (!sendResult.success) {
        console.warn(`  ⚠️ Failed to send ${channel} message:`, sendResult.error);
      }

      // Emit real-time update to dashboard
      emitNewMessage(conversation.id, tenantId, {
        conversationId: conversation.id,
        senderType: 'ai',
        content: aiResponse.responseText,
        channel,
      });

      // -------------------------------------------------------------------------
      // Step 9: Finalise
      // -------------------------------------------------------------------------
      await markWebhookProcessed(prisma, channel, normalizedMessage.externalMessageId);
      console.log(`  ✅ Message processed for conversation ${conversation.id}`);
    },
    {
      connection,
      concurrency: 5,
      limiter: { max: 50, duration: 1000 },
    },
  );

  // ---------------------------------------------------------------------------
  // Worker event handlers
  // ---------------------------------------------------------------------------
  worker.on('failed', async (job, err) => {
    console.error(`❌ Job ${job?.id} failed (attempt ${job?.attemptsMade}): ${err.message}`);

    // After all retries exhausted, mark webhook as permanently failed
    if (job && job.attemptsMade >= (job.opts?.attempts ?? 3)) {
      const { tenantId, normalizedMessage, channel } = job.data;
      await prisma.webhookLog.updateMany({
        where: { channel, externalMessageId: normalizedMessage.externalMessageId },
        data: {
          status: 'failed',
          processedAt: new Date(),
          errorMessage: err.message,
        },
      }).catch(() => { /* best effort */ });
    }
  });

  worker.on('completed', (job) => {
    console.log(`✅ Job ${job.id} completed in ${Date.now() - job.timestamp}ms`);
  });

  console.log('🔄 Message processing worker started (concurrency: 5)');
  return worker;
}

// =============================================================================
// Helpers
// =============================================================================

/** Send a message via the appropriate channel adapter for this tenant */
async function sendChannelMessage(
  providerRegistry: ProviderRegistry,
  prisma: PrismaClient,
  tenantId: string,
  channel: string,
  recipientPhone: string,
  text: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    // Load tenant channel credentials from DB
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) return { success: false, error: 'Tenant not found' };

    const channelConfig = buildChannelConfig(channel, tenant);
    if (!channelConfig) {
      return { success: false, error: `No ${channel} config for tenant ${tenantId}` };
    }

    const channelProvider = providerRegistry.resolveChannelProvider(channel, channelConfig);
    const result = await channelProvider.sendMessage({
      to: recipientPhone,
      text,
    });

    return { success: result.success, error: result.error };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

/** Extract channel-specific credentials from tenant DB record */
function buildChannelConfig(
  channel: string,
  tenant: { whatsappPhoneNumberId?: string | null; [key: string]: unknown },
): Record<string, string> | null {
  switch (channel) {
    case 'whatsapp':
      return {
        accessToken: (process.env.META_ACCESS_TOKEN ?? ''),
        phoneNumberId: tenant.whatsappPhoneNumberId ?? '',
        appSecret: (process.env.META_APP_SECRET ?? ''),
      };
    case 'instagram':
      return {
        accessToken: (process.env.INSTAGRAM_ACCESS_TOKEN ?? ''),
        pageId: '',
        appSecret: (process.env.INSTAGRAM_APP_SECRET ?? ''),
      };
    case 'email':
      return {
        apiKey: (process.env.SENDGRID_API_KEY ?? ''),
        fromEmail: 'support@replai.app',
        fromName: 'Replai Support',
        webhookSecret: (process.env.SENDGRID_INBOUND_WEBHOOK_SECRET ?? ''),
      };
    default:
      return null;
  }
}

/** Mark webhook log as processed */
async function markWebhookProcessed(
  prisma: PrismaClient,
  channel: string,
  externalMessageId: string,
) {
  await prisma.webhookLog.updateMany({
    where: { channel, externalMessageId },
    data: { status: 'processed', processedAt: new Date() },
  }).catch(() => { /* best effort — log may not exist in all code paths */ });
}
