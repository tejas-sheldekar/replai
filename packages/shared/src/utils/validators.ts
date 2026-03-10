/**
 * @replai/shared — Zod Validators
 *
 * Runtime validation schemas for all external inputs: webhooks, API requests,
 * environment variables. Zod gives us both TypeScript types and runtime checks.
 */

import { z } from 'zod';

// ---------------------------------------------------------------------------
// Environment Variables Validation
// Validates at startup — app crashes if required vars are missing
// ---------------------------------------------------------------------------

export const EnvSchema = z.object({
  // Database
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  // WhatsApp
  META_APP_SECRET: z.string().optional(),
  META_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_VERIFY_TOKEN: z.string().min(1).default('replai_verify_123'),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  MANAGEMENT_BOT_PHONE_NUMBER_ID: z.string().optional(),

  // Instagram
  INSTAGRAM_APP_SECRET: z.string().optional(),
  INSTAGRAM_ACCESS_TOKEN: z.string().optional(),

  // LLM
  ANTHROPIC_API_KEY: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  DEFAULT_MODEL: z.string().default('claude-sonnet-4-20250514'),
  FALLBACK_MODEL: z.string().default('gpt-4o-mini'),
  INTENT_MODEL: z.string().default('claude-haiku-4-20250514'),

  // Email
  SENDGRID_API_KEY: z.string().optional(),
  SENDGRID_INBOUND_WEBHOOK_SECRET: z.string().optional(),

  // S3/Minio
  S3_ENDPOINT: z.string().optional(),
  S3_BUCKET: z.string().default('replai-media'),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),

  // Auth
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('7d'),
  OTP_EXPIRY_SECONDS: z.coerce.number().default(300),

  // App
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3001),
  DASHBOARD_URL: z.string().url().default('http://localhost:3000'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('debug'),

  // Encryption
  ENCRYPTION_KEY: z.string().min(32),
});

export type Env = z.infer<typeof EnvSchema>;

// ---------------------------------------------------------------------------
// API Request Validators
// ---------------------------------------------------------------------------

/** Send a message from an agent */
export const SendMessageSchema = z.object({
  content: z.string().min(1).max(4096),
  mediaUrl: z.string().url().optional(),
  mediaType: z.string().optional(),
});

/** Update conversation mode */
export const UpdateModeSchema = z.object({
  mode: z.enum(['ai', 'agent', 'assist']),
});

/** Update stock quantity */
export const UpdateStockSchema = z.object({
  quantity: z.number().int().min(0),
  operation: z.enum(['set', 'adjust']).default('set'),
});

/** Create/update knowledge base entry */
export const KnowledgeEntrySchema = z.object({
  type: z.enum(['faq', 'policy', 'product_info', 'custom']),
  question: z.string().min(1).max(1000),
  answer: z.string().min(1).max(5000),
});

/** OTP request */
export const RequestOtpSchema = z.object({
  phone: z.string().min(10).max(15),
});

/** OTP verification */
export const VerifyOtpSchema = z.object({
  phone: z.string().min(10).max(15),
  otp: z.string().length(6),
});

/** Conversation list filters */
export const ConversationFilterSchema = z.object({
  status: z.enum(['active', 'resolved', 'escalated']).optional(),
  channel: z.enum(['whatsapp', 'instagram', 'email', 'web']).optional(),
  mode: z.enum(['ai', 'agent', 'assist']).optional(),
  assignedUserId: z.string().uuid().optional(),
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  search: z.string().max(200).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ---------------------------------------------------------------------------
// Tenant Config Validators
// ---------------------------------------------------------------------------

export const TenantAiConfigSchema = z.object({
  tone: z.enum(['professional', 'friendly', 'casual']).default('professional'),
  language: z.string().default('en'),
  supportedLanguages: z.array(z.string()).default(['en', 'hi']),
  escalationThreshold: z.number().min(0).max(1).default(0.6),
  customSystemPrompt: z.string().max(5000).nullable().default(null),
  maxResponseTokens: z.number().int().min(50).max(2000).default(500),
  enabledIntents: z
    .array(z.string())
    .default(['inventory_query', 'faq', 'order_status', 'complaint', 'general', 'greeting', 'thank_you']),
});
