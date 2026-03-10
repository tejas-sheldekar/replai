/**
 * PostgreSQL Inventory Adapter
 *
 * Default implementation of IInventoryProvider using Prisma + PostgreSQL.
 * Stateless: receives PrismaClient, performs operation, returns result.
 * All queries are scoped to tenantId — multi-tenancy is enforced here.
 */

import type { PrismaClient } from '@prisma/client';
import type { Product, StockInfo } from '@replai/shared';
import type { IInventoryProvider } from '../../interfaces/inventory.provider';

export class PostgresInventoryAdapter implements IInventoryProvider {
  constructor(private readonly prisma: PrismaClient) {}

  async getStock(tenantId: string, productId: string): Promise<StockInfo | null> {
    const result = await this.prisma.inventory.findFirst({
      where: { productId, tenantId },
      include: { product: true },
    });

    if (!result) return null;

    return {
      productId: result.productId,
      productName: result.product.name,
      sku: result.product.sku,
      quantity: result.quantity,
      lowStockThreshold: result.lowStockThreshold,
      isLowStock: result.quantity <= result.lowStockThreshold,
      updatedAt: result.updatedAt,
    };
  }

  async searchProducts(tenantId: string, query: string): Promise<Product[]> {
    const products = await this.prisma.product.findMany({
      where: {
        tenantId,
        isActive: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { sku: { contains: query, mode: 'insensitive' } },
          { category: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: 10,
    });

    return products.map(this.mapProduct);
  }

  async updateStock(
    tenantId: string,
    productId: string,
    quantity: number,
    operation: 'set' | 'adjust',
    updatedBy: string,
  ): Promise<void> {
    // Verify product belongs to tenant
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId },
    });

    if (!product) {
      throw new Error(`Product ${productId} not found for tenant ${tenantId}`);
    }

    if (operation === 'set') {
      await this.prisma.inventory.upsert({
        where: { productId },
        update: { quantity, lastUpdatedBy: updatedBy },
        create: { productId, tenantId, quantity, lastUpdatedBy: updatedBy },
      });
    } else {
      // 'adjust' — add or subtract
      await this.prisma.inventory.upsert({
        where: { productId },
        update: {
          quantity: { increment: quantity },
          lastUpdatedBy: updatedBy,
        },
        create: { productId, tenantId, quantity, lastUpdatedBy: updatedBy },
      });
    }
  }

  async getLowStockItems(
    tenantId: string,
    threshold?: number,
  ): Promise<(Product & { quantity: number })[]> {
    const inventoryItems = await this.prisma.inventory.findMany({
      where: {
        tenantId,
        // If threshold provided, use it; otherwise use per-product threshold
        ...(threshold !== undefined
          ? { quantity: { lte: threshold } }
          : {}),
        product: { isActive: true },
      },
      include: { product: true },
    });

    // Filter by per-product threshold if no global threshold was provided
    const filtered = threshold !== undefined
      ? inventoryItems
      : inventoryItems.filter((item) => item.quantity <= item.lowStockThreshold);

    return filtered.map((item) => ({
      ...this.mapProduct(item.product),
      quantity: item.quantity,
    }));
  }

  async getProduct(tenantId: string, productId: string): Promise<Product | null> {
    const product = await this.prisma.product.findFirst({
      where: { id: productId, tenantId, isActive: true },
    });
    return product ? this.mapProduct(product) : null;
  }

  async listProducts(tenantId: string): Promise<Product[]> {
    const products = await this.prisma.product.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
    });
    return products.map(this.mapProduct);
  }

  /** Map Prisma Product model to shared Product type */
  private mapProduct(product: {
    id: string;
    tenantId: string;
    name: string;
    sku: string;
    description: string | null;
    category: string | null;
    price: number;
    imageUrl: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): Product {
    return {
      id: product.id,
      tenantId: product.tenantId,
      name: product.name,
      sku: product.sku,
      description: product.description,
      category: product.category,
      price: product.price,
      imageUrl: product.imageUrl,
      isActive: product.isActive,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }
}
