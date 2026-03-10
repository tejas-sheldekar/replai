/**
 * Conversation Service
 *
 * Business logic for conversation management, separate from route handlers.
 * Routes should be thin controllers that delegate here.
 */

import type { PrismaClient } from '@prisma/client';

export class ConversationService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Find or create a conversation for an inbound customer message.
   * Reuses active conversations from the same customer on the same channel.
   */
  async findOrCreateConversation(
    tenantId: string,
    customerPhone: string,
    channel: string,
    customerName?: string,
  ) {
    // Look for an existing active conversation from this customer
    const existing = await this.prisma.conversation.findFirst({
      where: {
        tenantId,
        customerPhone,
        status: { in: ['active', 'escalated'] },
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    if (existing) return existing;

    // Create new conversation
    return this.prisma.conversation.create({
      data: {
        tenantId,
        customerPhone,
        customerName: customerName ?? null,
        channel,
        mode: 'ai',
        status: 'active',
      },
    });
  }

  /**
   * Get conversation with full details for dashboard display.
   */
  async getConversationDetail(tenantId: string, conversationId: string) {
    return this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        context: true,
        assignedUser: { select: { id: true, name: true } },
        escalations: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
  }
}
