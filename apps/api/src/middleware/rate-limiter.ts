/**
 * Rate Limiter Middleware
 *
 * Per-tenant and per-channel rate limiting to prevent abuse.
 * Uses the @fastify/rate-limit plugin under the hood (configured in server.ts).
 * This file provides additional tenant-specific rate limit helpers.
 */

import type { FastifyRequest, FastifyReply, FastifyInstance } from 'fastify';

/** Default rate limits per endpoint category */
export const RATE_LIMITS = {
  /** Webhook endpoints — high limit (Meta may send bursts) */
  webhook: { max: 1000, timeWindow: '1 minute' },
  /** API endpoints — moderate limit per tenant */
  api: { max: 100, timeWindow: '1 minute' },
  /** Auth endpoints — low limit to prevent brute force */
  auth: { max: 10, timeWindow: '5 minutes' },
} as const;

/**
 * Creates a tenant-aware rate limit key generator.
 * Uses tenantId + IP to scope rate limits per tenant.
 */
export function tenantRateLimitKeyGenerator(request: FastifyRequest): string {
  const tenantId = (request as unknown as { tenantId?: string }).tenantId ?? 'anonymous';
  return `${tenantId}:${request.ip}`;
}
