/**
 * Tenant Scope Middleware
 *
 * Extracts tenant ID from the JWT token and attaches it to the request.
 * Every authenticated request is scoped to a tenant — this is the
 * fundamental multi-tenancy enforcement layer.
 *
 * If a query ever returns data from another tenant, it's a critical bug.
 */

import type { FastifyRequest, FastifyReply } from 'fastify';

export async function tenantScope(request: FastifyRequest, reply: FastifyReply) {
  try {
    // Extract JWT from Authorization header
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return reply.code(401).send({ error: 'Missing authorization token' });
    }

    const token = authHeader.substring(7);

    // TODO: Replace with proper JWT verification using @fastify/jwt
    // For now, decode the base64 token from our auth endpoint
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString()) as {
      userId: string;
      tenantId: string;
      role: string;
      exp: number;
    };

    // Check expiry
    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return reply.code(401).send({ error: 'Token expired' });
    }

    // Attach tenant context to request
    (request as unknown as Record<string, unknown>).tenantId = decoded.tenantId;
    (request as unknown as Record<string, unknown>).userId = decoded.userId;
    (request as unknown as Record<string, unknown>).userRole = decoded.role;
  } catch {
    return reply.code(401).send({ error: 'Invalid token' });
  }
}
