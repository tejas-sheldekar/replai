/**
 * Analytics Aggregator Worker
 *
 * Periodic job that rolls up analytics data for the dashboard.
 * Can be triggered by a cron schedule or on-demand.
 */

import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import type { PrismaClient } from '@prisma/client';
import type { AnalyticsAggregationJob } from '../jobs';
import { QUEUE_NAMES } from '../queues';

export function startAnalyticsWorker(redisUrl: string, prisma: PrismaClient) {
  const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

  const worker = new Worker<AnalyticsAggregationJob>(
    QUEUE_NAMES.ANALYTICS,
    async (job) => {
      const { tenantId, type, timestamp } = job.data;

      console.log(`📊 Running ${type} analytics aggregation for tenant ${tenantId}`);

      // TODO: Implement analytics rollup:
      // - Intent distribution counts
      // - Average response time
      // - Conversation volume by hour
      // - Top queried products
      // - Resolution rates
      // - AI vs. agent response ratio
    },
    { connection, concurrency: 1 },
  );

  console.log('🔄 Analytics aggregator worker started');
  return worker;
}
