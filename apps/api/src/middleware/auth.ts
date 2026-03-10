/**
 * Auth Middleware
 *
 * Reusable auth hooks for route protection.
 * Uses tenantScope under the hood + adds role-based checks.
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import { tenantScope } from './tenant-scope';

/** Require any authenticated user */
export async function requireAuth(request: FastifyRequest, reply: FastifyReply) {
  return tenantScope(request, reply);
}

/** Require owner or agent role */
export async function requireAgentOrOwner(request: FastifyRequest, reply: FastifyReply) {
  await tenantScope(request, reply);
  const role = (request as unknown as { userRole?: string }).userRole;
  if (role !== 'owner' && role !== 'agent') {
    return reply.code(403).send({ error: 'Insufficient permissions' });
  }
}

/** Require owner role only */
export async function requireOwner(request: FastifyRequest, reply: FastifyReply) {
  await tenantScope(request, reply);
  const role = (request as unknown as { userRole?: string }).userRole;
  if (role !== 'owner') {
    return reply.code(403).send({ error: 'Owner access required' });
  }
}
