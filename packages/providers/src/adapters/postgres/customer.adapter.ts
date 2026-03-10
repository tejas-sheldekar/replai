/**
 * PostgreSQL Customer Adapter
 *
 * Default implementation of ICustomerProvider using Prisma + PostgreSQL.
 */

import type { PrismaClient } from '@prisma/client';
import type { ICustomerProvider, CustomerProfile, CustomerPreferences } from '../../interfaces/customer.provider';

export class PostgresCustomerAdapter implements ICustomerProvider {
  constructor(private readonly prisma: PrismaClient) {}

  async getCustomerProfile(tenantId: string, phone: string): Promise<CustomerProfile | null> {
    const conversations = await this.prisma.conversation.findMany({
      where: { tenantId, customerPhone: phone },
      orderBy: { lastMessageAt: 'desc' },
      take: 1,
      select: {
        customerName: true,
        lastMessageAt: true,
      },
    });

    if (conversations.length === 0) return null;

    const totalConversations = await this.prisma.conversation.count({
      where: { tenantId, customerPhone: phone },
    });

    const latest = conversations[0]!;

    return {
      phone,
      name: latest.customerName,
      totalConversations,
      lastContactedAt: latest.lastMessageAt,
      preferredLanguage: null, // TODO: detect from message history
      tags: [],
    };
  }

  async getConversationHistory(
    tenantId: string,
    phone: string,
    limit = 10,
  ): Promise<
    Array<{
      conversationId: string;
      channel: string;
      status: string;
      messageCount: number;
      lastMessageAt: Date;
    }>
  > {
    const conversations = await this.prisma.conversation.findMany({
      where: { tenantId, customerPhone: phone },
      orderBy: { lastMessageAt: 'desc' },
      take: limit,
      select: {
        id: true,
        channel: true,
        status: true,
        messageCount: true,
        lastMessageAt: true,
      },
    });

    return conversations.map((c) => ({
      conversationId: c.id,
      channel: c.channel,
      status: c.status,
      messageCount: c.messageCount,
      lastMessageAt: c.lastMessageAt,
    }));
  }

  async updateCustomerPreferences(
    _tenantId: string,
    _phone: string,
    _prefs: CustomerPreferences,
  ): Promise<void> {
    // TODO: Implement when customer preferences table is added
    // For now, customer preferences are inferred from conversation context
  }
}
