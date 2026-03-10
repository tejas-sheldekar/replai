/**
 * Instagram Webhook Routes
 *
 * Handles Instagram DM webhooks via Meta Graph API.
 * Same verification pattern as WhatsApp.
 */

import type { FastifyPluginAsync } from 'fastify';

export const instagramWebhookRoutes: FastifyPluginAsync = async (app) => {
  /** GET — Meta webhook verification challenge */
  app.get('/', async (request, reply) => {
    const query = request.query as {
      'hub.mode'?: string;
      'hub.verify_token'?: string;
      'hub.challenge'?: string;
    };

    if (
      query['hub.mode'] === 'subscribe' &&
      query['hub.verify_token'] === app.env.WHATSAPP_VERIFY_TOKEN // Same verify token for both
    ) {
      return reply.code(200).send(query['hub.challenge']);
    }
    return reply.code(403).send('Verification failed');
  });

  /** POST — Receive inbound Instagram DMs */
  app.post('/', async (request, reply) => {
    try {
      const payload = request.body as Record<string, unknown>;

      // TODO: Resolve tenant from Instagram page ID
      // For now, return 200 to acknowledge
      app.log.info('Instagram webhook received (processing not yet implemented)');

      return reply.code(200).send('OK');
    } catch (error) {
      app.log.error(error, 'Error processing Instagram webhook');
      return reply.code(200).send('OK');
    }
  });
};
