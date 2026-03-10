/**
 * Context Manager
 *
 * Maintains rolling conversation context per conversation.
 * Uses rolling summaries instead of full history to optimize LLM costs.
 */

import type { PrismaClient } from '@prisma/client';
import type { ConversationContext } from '@replai/shared';

export class ContextManager {
  constructor(private readonly prisma: PrismaClient) {}

  /** Load the current context for a conversation */
  async loadContext(conversationId: string): Promise<ConversationContext | null> {
    const context = await this.prisma.conversationContext.findUnique({
      where: { conversationId },
    });

    if (!context) return null;

    return {
      id: context.id,
      conversationId: context.conversationId,
      ragDocsUsed: context.ragDocsUsed as string[],
      inventoryItemsQueried: context.inventoryItemsQueried as string[],
      intentHistory: context.intentHistory as ConversationContext['intentHistory'],
      rollingSummary: context.rollingSummary,
      updatedAt: context.updatedAt,
    };
  }

  /** Update context after processing a message */
  async updateContext(
    conversationId: string,
    update: {
      intent: string;
      confidence: number;
      ragDocsUsed: string[];
      toolsCalled: string[];
      messageText: string;
      responseText: string;
    },
  ): Promise<void> {
    const existing = await this.prisma.conversationContext.findUnique({
      where: { conversationId },
    });

    const intentHistory = (existing?.intentHistory as Array<{ intent: string; confidence: number; timestamp: string }>) ?? [];
    intentHistory.push({
      intent: update.intent,
      confidence: update.confidence,
      timestamp: new Date().toISOString(),
    });

    // Keep only last 20 intents
    const trimmedHistory = intentHistory.slice(-20);

    // Build rolling summary (append a brief description of this exchange)
    const existingSummary = existing?.rollingSummary ?? '';
    const summaryAddition = `Customer asked about ${update.intent}. `;
    const newSummary = (existingSummary + summaryAddition).slice(-2000); // Keep last ~2000 chars

    // Merge RAG docs
    const existingRagDocs = (existing?.ragDocsUsed as string[]) ?? [];
    const mergedRagDocs = [...new Set([...existingRagDocs, ...update.ragDocsUsed])].slice(-20);

    await this.prisma.conversationContext.upsert({
      where: { conversationId },
      update: {
        intentHistory: trimmedHistory,
        rollingSummary: newSummary,
        ragDocsUsed: mergedRagDocs,
      },
      create: {
        conversationId,
        intentHistory: trimmedHistory,
        rollingSummary: newSummary,
        ragDocsUsed: mergedRagDocs,
        inventoryItemsQueried: [],
      },
    });
  }
}
