/**
 * Job Type Definitions
 *
 * Typed payloads for all BullMQ jobs.
 */

import type { UnifiedMessage } from '@replai/shared';

// ---------------------------------------------------------------------------
// Message Processing Job
// ---------------------------------------------------------------------------

export interface MessageProcessingJob {
  tenantId: string;
  normalizedMessage: UnifiedMessage;
  channel: string;
}

// ---------------------------------------------------------------------------
// Escalation Job
// ---------------------------------------------------------------------------

export interface EscalationJob {
  tenantId: string;
  conversationId: string;
  reason: string;
  aiConfidence: number;
}

// ---------------------------------------------------------------------------
// Analytics Aggregation Job
// ---------------------------------------------------------------------------

export interface AnalyticsAggregationJob {
  tenantId: string;
  type: 'daily' | 'hourly';
  timestamp: string;
}
