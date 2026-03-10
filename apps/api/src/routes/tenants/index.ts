/**
 * Tenant Management Routes
 *
 * Super-admin endpoints for creating and configuring tenants.
 */

import type { FastifyPluginAsync } from 'fastify';
import { TenantAiConfigSchema } from '@replai/shared';

export const tenantRoutes: FastifyPluginAsync = async (app) => {
  // TODO: Add super-admin auth middleware

  /** POST /tenants — Create new tenant */
  app.post('/', async (request, reply) => {
    try {
      const body = request.body as {
        name: string;
        slug: string;
        plan?: string;
        whatsappPhoneNumber?: string;
        whatsappPhoneNumberId?: string;
      };

      const tenant = await app.prisma.tenant.create({
        data: {
          name: body.name,
          slug: body.slug,
          plan: body.plan ?? 'free',
          whatsappPhoneNumber: body.whatsappPhoneNumber,
          whatsappPhoneNumberId: body.whatsappPhoneNumberId,
          aiConfig: TenantAiConfigSchema.parse({}), // Use defaults
        },
      });

      return reply.code(201).send(tenant);
    } catch (error) {
      app.log.error(error, 'Error creating tenant');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** GET /tenants/:id/config — Get tenant config */
  app.get<{ Params: { id: string } }>('/:id/config', async (request, reply) => {
    try {
      const tenant = await app.prisma.tenant.findUnique({
        where: { id: request.params.id },
        include: { providerConfigs: true },
      });

      if (!tenant) {
        return reply.code(404).send({ error: 'Tenant not found' });
      }

      return {
        id: tenant.id,
        name: tenant.name,
        aiConfig: tenant.aiConfig,
        storeHours: tenant.storeHours,
        providerConfigs: tenant.providerConfigs,
      };
    } catch (error) {
      app.log.error(error, 'Error fetching tenant config');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** PUT /tenants/:id/config — Update tenant config */
  app.put<{ Params: { id: string } }>('/:id/config', async (request, reply) => {
    try {
      const body = request.body as {
        aiConfig?: Record<string, unknown>;
        storeHours?: Record<string, unknown>;
      };

      const tenant = await app.prisma.tenant.update({
        where: { id: request.params.id },
        data: {
          ...(body.aiConfig ? { aiConfig: body.aiConfig } : {}),
          ...(body.storeHours ? { storeHours: body.storeHours } : {}),
        },
      });

      return tenant;
    } catch (error) {
      app.log.error(error, 'Error updating tenant config');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });
};
