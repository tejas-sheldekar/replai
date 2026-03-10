/**
 * WhatsApp Webhook Routes
 *
 * Two endpoints:
 * 1. GET  /webhooks/whatsapp — Meta webhook verification challenge
 * 2. POST /webhooks/whatsapp — Receive inbound messages
 *
 * The POST handler:
 * - Verifies the webhook signature (HMAC-SHA256)
 * - Parses the WhatsApp-specific payload
 * - Normalizes to unified message schema
 * - Checks for duplicate messages (externalMessageId)
 * - Resolves tenant from the receiving phone number ID
 * - Enqueues a BullMQ job for async processing
 * - Returns 200 OK immediately (< 500ms requirement for Meta)
 */

import type { FastifyPluginAsync } from 'fastify';
import crypto from 'crypto';
import { normalizeWhatsAppMessage } from '@replai/shared';
import { getMessageQueue } from '../../queue/queues';

export const webhookRoutes: FastifyPluginAsync = async (app) => {
  /**
   * GET /webhooks/whatsapp
   * Meta webhook verification challenge.
   * Meta sends hub.mode, hub.verify_token, hub.challenge as query params.
   */
  app.get('/', async (request, reply) => {
    const query = request.query as {
      'hub.mode'?: string;
      'hub.verify_token'?: string;
      'hub.challenge'?: string;
    };

    if (
      query['hub.mode'] === 'subscribe' &&
      query['hub.verify_token'] === app.env.WHATSAPP_VERIFY_TOKEN
    ) {
      app.log.info('✅ WhatsApp webhook verification successful');
      return reply.code(200).send(query['hub.challenge']);
    }

    app.log.warn('❌ WhatsApp webhook verification failed');
    return reply.code(403).send('Verification failed');
  });

  /**
   * POST /webhooks/whatsapp
   * Receive inbound WhatsApp messages.
   */
  app.post('/', {
    config: {
      // Disable body limit for raw body access (needed for signature verification)
      rawBody: true,
    },
  }, async (request, reply) => {
    const startTime = Date.now();

    try {
      // Step 1: Verify webhook signature
      const signature = request.headers['x-hub-signature-256'] as string | undefined;
      if (signature && app.env.META_APP_SECRET) {
        const rawBody = JSON.stringify(request.body);
        const expectedSignature = crypto
          .createHmac('sha256', app.env.META_APP_SECRET)
          .update(rawBody)
          .digest('hex');

        if (`sha256=${expectedSignature}` !== signature) {
          app.log.warn('WhatsApp webhook signature verification failed');
          return reply.code(401).send({ error: 'Invalid signature' });
        }
      }

      const payload = request.body as Record<string, unknown>;

      // Step 2: Extract the phone number ID to resolve tenant
      const entry = (payload.entry as Array<Record<string, unknown>>)?.[0];
      const changes = (entry?.changes as Array<Record<string, unknown>>)?.[0];
      const value = changes?.value as Record<string, unknown> | undefined;
      const metadata = value?.metadata as { phone_number_id?: string } | undefined;
      const phoneNumberId = metadata?.phone_number_id;

      if (!phoneNumberId) {
        // This might be a status update, not a message — acknowledge it
        return reply.code(200).send('OK');
      }

      // Step 3: Resolve tenant from phone number ID
      const tenant = await app.prisma.tenant.findFirst({
        where: { whatsappPhoneNumberId: phoneNumberId },
      });

      if (!tenant) {
        app.log.warn({ phoneNumberId }, 'No tenant found for WhatsApp phone number ID');
        return reply.code(200).send('OK'); // Still return 200 — don't let Meta retry
      }

      // Step 4: Normalize the message
      const normalizedMessage = normalizeWhatsAppMessage(payload as Parameters<typeof normalizeWhatsAppMessage>[0], tenant.id);

      if (!normalizedMessage) {
        // Not a message event (could be status update, read receipt, etc.)
        return reply.code(200).send('OK');
      }

      // Step 5: Check for duplicate messages
      const existingLog = await app.prisma.webhookLog.findUnique({
        where: {
          channel_externalMessageId: {
            channel: 'whatsapp',
            externalMessageId: normalizedMessage.externalMessageId,
          },
        },
      });

      if (existingLog) {
        app.log.info({ externalMessageId: normalizedMessage.externalMessageId }, 'Duplicate WhatsApp message, skipping');
        return reply.code(200).send('OK');
      }

      // Step 6: Log the webhook
      await app.prisma.webhookLog.create({
        data: {
          tenantId: tenant.id,
          channel: 'whatsapp',
          externalMessageId: normalizedMessage.externalMessageId,
          payload: payload as Record<string, unknown>,
          status: 'received',
        },
      });

      // Step 7: Enqueue for async processing
      const messageQueue = getMessageQueue();
      await messageQueue.add(
        'process-message',
        {
          tenantId: tenant.id,
          normalizedMessage,
          channel: 'whatsapp',
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: 100,
          removeOnFail: 1000,
        },
      );

      const processingTime = Date.now() - startTime;
      app.log.info(
        { tenantId: tenant.id, externalMessageId: normalizedMessage.externalMessageId, processingTime },
        'WhatsApp message enqueued for processing',
      );

      // Step 8: Return 200 immediately (Meta requires < 500ms)
      return reply.code(200).send('OK');
    } catch (error) {
      app.log.error(error, 'Error processing WhatsApp webhook');
      // Still return 200 to prevent Meta from retrying
      return reply.code(200).send('OK');
    }
  });
};
