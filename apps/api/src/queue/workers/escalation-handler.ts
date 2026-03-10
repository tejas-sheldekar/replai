/**
 * Escalation Handler Worker
 *
 * Processes escalation events: notifies agents, creates dashboard alerts,
 * sends push notifications.
 */

import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import type { PrismaClient } from '@prisma/client';
import type { EscalationJob } from '../jobs';
import { QUEUE_NAMES } from '../queues';

export function startEscalationWorker(redisUrl: string, prisma: PrismaClient) {
  const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

  const worker = new Worker<EscalationJob>(
    QUEUE_NAMES.ESCALATION,
    async (job) => {
      const { tenantId, conversationId, reason, aiConfidence } = job.data;

      console.log(`🚨 Escalation for conversation ${conversationId}: ${reason}`);

      // Create escalation record
      await prisma.escalation.create({
        data: {
          conversationId,
          tenantId,
          reason,
          aiConfidenceAtEscalation: aiConfidence,
          status: 'pending',
        },
      });

      // Update conversation status
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { status: 'escalated' },
      });

      // TODO: Assign to available agent (round-robin or skill-based)
      // TODO: Send push notification to assignee
      // TODO: Emit WebSocket event for dashboard real-time update
    },
    { connection, concurrency: 3 },
  );

  worker.on('failed', (job, err) => {
    console.error(`❌ Escalation job ${job?.id} failed:`, err.message);
  });

  console.log('🔄 Escalation handler worker started');
  return worker;
}
