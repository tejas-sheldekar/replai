/**
 * Inventory Routes
 *
 * CRUD for products and stock levels.
 * All routes are tenant-scoped.
 */

import type { FastifyPluginAsync } from 'fastify';
import { UpdateStockSchema } from '@replai/shared';

export const inventoryRoutes: FastifyPluginAsync = async (app) => {
  // TODO: Add auth middleware

  /** GET /inventory — List all products with stock levels */
  app.get('/', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;

      const products = await app.prisma.product.findMany({
        where: { tenantId, isActive: true },
        include: { inventory: true },
        orderBy: { name: 'asc' },
      });

      return { data: products };
    } catch (error) {
      app.log.error(error, 'Error listing inventory');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** GET /inventory/low-stock — Products below threshold */
  app.get('/low-stock', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;
      const inventoryProvider = app.providerRegistry.resolveInventoryProvider();
      const items = await inventoryProvider.getLowStockItems(tenantId);
      return { data: items };
    } catch (error) {
      app.log.error(error, 'Error fetching low stock items');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** GET /inventory/:productId — Single product detail */
  app.get<{ Params: { productId: string } }>('/:productId', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;

      const product = await app.prisma.product.findFirst({
        where: { id: request.params.productId, tenantId },
        include: { inventory: true },
      });

      if (!product) {
        return reply.code(404).send({ error: 'Product not found' });
      }

      return product;
    } catch (error) {
      app.log.error(error, 'Error fetching product');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** POST /inventory/:productId/update — Update stock quantity */
  app.post<{ Params: { productId: string } }>('/:productId/update', async (request, reply) => {
    try {
      const tenantId = (request as unknown as { tenantId: string }).tenantId;
      const userId = (request as unknown as { userId: string }).userId;
      const body = UpdateStockSchema.parse(request.body);

      const inventoryProvider = app.providerRegistry.resolveInventoryProvider();
      await inventoryProvider.updateStock(
        tenantId,
        request.params.productId,
        body.quantity,
        body.operation,
        userId,
      );

      return { success: true };
    } catch (error) {
      app.log.error(error, 'Error updating stock');
      return reply.code(500).send({ error: 'Internal server error' });
    }
  });

  /** POST /inventory/bulk-update — CSV upload for bulk stock update */
  app.post('/bulk-update', async (request, reply) => {
    // TODO: Implement CSV parsing and batch update
    return reply.code(501).send({ error: 'Bulk update not yet implemented' });
  });
};
