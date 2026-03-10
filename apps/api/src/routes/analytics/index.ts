/**
 * Analytics Routes
 *
 * Aggregated metrics for the dashboard.
 */

import type { FastifyPluginAsync } from 'fastify';

export const analyticsRoutes: FastifyPluginAsync = async (app) => {
  // TODO: Add auth middleware

  /** GET /analytics/overview — Summary stats */
  app.get('/overview', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;

      const [totalConversations, activeConversations, escalatedConversations, resolvedToday] =
        await Promise.all([
          app.prisma.conversation.count({ where: { tenantId } }),
          app.prisma.conversation.count({ where: { tenantId, status: 'active' } }),
          app.prisma.conversation.count({ where: { tenantId, status: 'escalated' } }),
          app.prisma.conversation.count({
            where: {
              tenantId,
              status: 'resolved',
              resolvedAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
            },
          }),
        ]);

      return {
        totalConversations,
        activeConversations,
        escalatedConversations,
        resolvedToday,
      };
    } catch (error) {
      app.log.error(error, 'Error fetching analytics overview');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** GET /analytics/intents — Intent distribution */
  app.get('/intents', async (_request, reply) => {
    // TODO: Aggregate intent data from messages
    return { data: [] };
  });

  /** GET /analytics/products — Top queried products */
  app.get('/products', async (_request, reply) => {
    // TODO: Aggregate from conversation_context.inventoryItemsQueried
    return { data: [] };
  });

  /** GET /analytics/peak-hours — Conversation volume by hour */
  app.get('/peak-hours', async (_request, reply) => {
    // TODO: Aggregate message timestamps by hour
    return { data: [] };
  });
};
