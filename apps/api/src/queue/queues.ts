/**
 * BullMQ Queue Definitions — with DLQ and Retry Config
 *
 * Default job options for production-grade reliability:
 *   - 3 attempts with exponential backoff (1s → 2s → 4s)
 *   - removeOnComplete: keep last 1000 for debugging
 *   - removeOnFail: keep last 5000 for forensics
 */

import { Queue, type JobsOptions } from 'bullmq';
import IORedis from 'ioredis';

// ---------------------------------------------------------------------------
// Queue Names
// ---------------------------------------------------------------------------

export const QUEUE_NAMES = {
  /** Main message processing queue: normalize → classify → respond */
  MESSAGE_PROCESSING: 'message-processing',
  /** Escalation notification queue */
  ESCALATION: 'escalation',
  /** Periodic analytics aggregation */
  ANALYTICS: 'analytics-aggregation',
} as const;

// ---------------------------------------------------------------------------
// Default Job Options (retry + DLQ config)
// ---------------------------------------------------------------------------

/** Standard retry config for all message processing jobs */
export const MESSAGE_JOB_DEFAULTS: JobsOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 1000, // 1s → 2s → 4s
  },
  removeOnComplete: { count: 1000 },
  removeOnFail: { count: 5000 }, // Keep failures for debugging
};

/** Escalation jobs get more retries — notifications are critical */
export const ESCALATION_JOB_DEFAULTS: JobsOptions = {
  attempts: 5,
  backoff: {
    type: 'exponential',
    delay: 2000,
  },
  removeOnComplete: { count: 500 },
  removeOnFail: { count: 2000 },
};

// ---------------------------------------------------------------------------
// Queue Instances (lazy-initialized)
// ---------------------------------------------------------------------------

let connection: IORedis | null = null;
let messageQueue: Queue | null = null;
let escalationQueue: Queue | null = null;
let analyticsQueue: Queue | null = null;

/**
 * Initialize all queues with the given Redis URL.
 * Call this once during server startup.
 */
export function setupQueues(redisUrl: string) {
  connection = new IORedis(redisUrl, {
    maxRetriesPerRequest: null, // Required by BullMQ
    enableReadyCheck: false,
  });

  connection.on('connect', () => console.log('✅ Redis connected'));
  connection.on('error', (err) => console.error('❌ Redis error:', err.message));

  messageQueue = new Queue(QUEUE_NAMES.MESSAGE_PROCESSING, {
    connection,
    defaultJobOptions: MESSAGE_JOB_DEFAULTS,
  });

  escalationQueue = new Queue(QUEUE_NAMES.ESCALATION, {
    connection,
    defaultJobOptions: ESCALATION_JOB_DEFAULTS,
  });

  analyticsQueue = new Queue(QUEUE_NAMES.ANALYTICS, {
    connection,
    defaultJobOptions: { attempts: 1, removeOnComplete: 100, removeOnFail: 100 },
  });

  return { messageQueue, escalationQueue, analyticsQueue };
}

/** Get the message processing queue (must call setupQueues first) */
export function getMessageQueue(): Queue {
  if (!messageQueue) throw new Error('Queues not initialized — call setupQueues() first');
  return messageQueue;
}

export function getEscalationQueue(): Queue {
  if (!escalationQueue) throw new Error('Queues not initialized — call setupQueues() first');
  return escalationQueue;
}

export function getAnalyticsQueue(): Queue {
  if (!analyticsQueue) throw new Error('Queues not initialized — call setupQueues() first');
  return analyticsQueue;
}

/** Close all queue connections (for graceful shutdown) */
export async function closeQueues(): Promise<void> {
  await Promise.all([
    messageQueue?.close(),
    escalationQueue?.close(),
    analyticsQueue?.close(),
    connection?.quit(),
  ]);
}
