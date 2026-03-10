/**
 * Email Webhook Routes
 *
 * Handles inbound email parsing from SendGrid.
 */

import type { FastifyPluginAsync } from 'fastify';

export const emailWebhookRoutes: FastifyPluginAsync = async (app) => {
  /** POST — SendGrid inbound parse webhook */
  app.post('/', async (request, reply) => {
    try {
      const payload = request.body as Record<string, unknown>;

      // TODO: Parse SendGrid inbound email payload
      // TODO: Resolve tenant from recipient email address
      app.log.info('Email webhook received (processing not yet implemented)');

      return reply.code(200).send('OK');
    } catch (error) {
      app.log.error(error, 'Error processing email webhook');
      return reply.code(200).send('OK');
    }
  });
};
