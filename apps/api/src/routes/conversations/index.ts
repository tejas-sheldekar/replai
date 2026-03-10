/**
 * Conversation Routes
 *
 * CRUD for conversations, messages, and mode management.
 * All routes are tenant-scoped via JWT middleware.
 */

import type { FastifyPluginAsync } from 'fastify';
import { ConversationFilterSchema, SendMessageSchema, UpdateModeSchema } from '@replai/shared';

export const conversationRoutes: FastifyPluginAsync = async (app) => {
  // TODO: Add auth middleware to all routes in this plugin

  /** GET /conversations — List conversations with filters */
  app.get('/', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;
      const filters = ConversationFilterSchema.parse(request.query);

      const where: Record<string, unknown> = { tenantId };
      if (filters.status) where.status = filters.status;
      if (filters.channel) where.channel = filters.channel;
      if (filters.mode) where.mode = filters.mode;
      if (filters.assignedUserId) where.assignedUserId = filters.assignedUserId;

      const [conversations, total] = await Promise.all([
        app.prisma.conversation.findMany({
          where,
          orderBy: { lastMessageAt: 'desc' },
          skip: (filters.page - 1) * filters.limit,
          take: filters.limit,
          include: {
            assignedUser: { select: { id: true, name: true } },
            _count: { select: { messages: true } },
          },
        }),
        app.prisma.conversation.count({ where }),
      ]);

      return { data: conversations, total, page: filters.page, limit: filters.limit };
    } catch (error) {
      app.log.error(error, 'Error listing conversations');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** GET /conversations/:id — Conversation detail with messages + context */
  app.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;

      const conversation = await app.prisma.conversation.findFirst({
        where: { id: request.params.id, tenantId },
        include: {
          messages: { orderBy: { createdAt: 'asc' } },
          context: true,
          assignedUser: { select: { id: true, name: true } },
          escalations: { orderBy: { createdAt: 'desc' }, take: 5 },
        },
      });

      if (!conversation) {
        return reply.code(404).send({ error: 'Conversation not found' });
      }

      return conversation;
    } catch (error) {
      app.log.error(error, 'Error fetching conversation');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** POST /conversations/:id/messages — Send agent reply */
  app.post<{ Params: { id: string } }>('/:id/messages', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;
      const body = SendMessageSchema.parse(request.body);

      const conversation = await app.prisma.conversation.findFirst({
        where: { id: request.params.id, tenantId },
      });

      if (!conversation) {
        return reply.code(404).send({ error: 'Conversation not found' });
      }

      // Create the agent message
      const message = await app.prisma.message.create({
        data: {
          conversationId: conversation.id,
          tenantId,
          senderType: 'agent',
          content: body.content,
          mediaUrl: body.mediaUrl,
          mediaType: body.mediaType,
        },
      });

      // Auto-flip mode to 'agent' when a human sends a message
      await app.prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          mode: 'agent',
          lastMessageAt: new Date(),
          messageCount: { increment: 1 },
        },
      });

      // TODO: Send the message via the appropriate channel adapter
      // TODO: Emit WebSocket event for real-time dashboard update

      return reply.code(201).send(message);
    } catch (error) {
      app.log.error(error, 'Error sending agent message');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** PATCH /conversations/:id/mode — Change conversation mode */
  app.patch<{ Params: { id: string } }>('/:id/mode', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;
      const body = UpdateModeSchema.parse(request.body);

      const conversation = await app.prisma.conversation.update({
        where: { id: request.params.id, tenantId },
        data: { mode: body.mode },
      });

      return conversation;
    } catch (error) {
      app.log.error(error, 'Error updating conversation mode');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** PATCH /conversations/:id/resolve — Mark conversation as resolved */
  app.patch<{ Params: { id: string } }>('/:id/resolve', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;
      const userId = (request as unknown as { userId: string }).userId;

      const conversation = await app.prisma.conversation.update({
        where: { id: request.params.id, tenantId },
        data: {
          status: 'resolved',
          mode: 'ai', // Reset mode to AI on resolution
          resolvedAt: new Date(),
          resolvedBy: userId,
        },
      });

      return conversation;
    } catch (error) {
      app.log.error(error, 'Error resolving conversation');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** PATCH /conversations/:id/assign — Assign to team member */
  app.patch<{ Params: { id: string } }>('/:id/assign', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;
      const { userId } = request.body as { userId: string };

      const conversation = await app.prisma.conversation.update({
        where: { id: request.params.id, tenantId },
        data: { assignedUserId: userId },
      });

      return conversation;
    } catch (error) {
      app.log.error(error, 'Error assigning conversation');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });
};
