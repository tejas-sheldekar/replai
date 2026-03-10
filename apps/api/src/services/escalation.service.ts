/**
 * Escalation Service
 *
 * Manages the escalation lifecycle: creation, agent assignment, resolution.
 */

import type { PrismaClient } from '@prisma/client';
import type { EscalationReason } from '@replai/shared';

export class EscalationService {
  constructor(private readonly prisma: PrismaClient) {}

  /** Create a new escalation and update conversation status */
  async createEscalation(
    tenantId: string,
    conversationId: string,
    reason: EscalationReason,
    aiConfidence?: number,
  ) {
    const escalation = await this.prisma.escalation.create({
      data: {
        tenantId,
        conversationId,
        reason,
        aiConfidenceAtEscalation: aiConfidence ?? null,
        status: 'pending',
      },
    });

    // Update conversation status
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { status: 'escalated' },
    });

    return escalation;
  }

  /** Assign an escalation to an agent (round-robin) */
  async assignToAgent(tenantId: string, escalationId: string) {
    // Find available agents (round-robin: pick the agent with the fewest active escalations)
    const agents = await this.prisma.user.findMany({
      where: { tenantId, role: { in: ['owner', 'agent'] }, isActive: true },
      include: {
        _count: {
          select: {
            assignedEscalations: {
              where: { status: { in: ['pending', 'claimed'] } },
            },
          },
        },
      },
      orderBy: { assignedEscalations: { _count: 'asc' } },
    });

    const agent = agents[0];
    if (!agent) return null;

    return this.prisma.escalation.update({
      where: { id: escalationId },
      data: { assignedUserId: agent.id },
    });
  }
}
