/**
 * Inventory Provider Interface
 *
 * Defines the contract for accessing inventory/product data.
 * Default implementation: PostgresInventoryAdapter (uses Prisma).
 * Phase 2 will add MongoDB, Shopify API, and custom ERP adapters.
 *
 * IMPORTANT: Core orchestrator code must ONLY interact with inventory
 * through this interface — never import Prisma directly in business logic.
 */

import type { Product, StockInfo } from '@replai/shared';

export interface IInventoryProvider {
  /** Get stock info for a specific product */
  getStock(tenantId: string, productId: string): Promise<StockInfo | null>;

  /** Search products by query string (name, SKU, description) */
  searchProducts(tenantId: string, query: string): Promise<Product[]>;

  /** Update stock quantity for a product */
  updateStock(
    tenantId: string,
    productId: string,
    quantity: number,
    operation: 'set' | 'adjust',
    updatedBy: string,
  ): Promise<void>;

  /** Get all products below their low-stock threshold */
  getLowStockItems(tenantId: string, threshold?: number): Promise<(Product & { quantity: number })[]>;

  /** Get a single product by ID */
  getProduct(tenantId: string, productId: string): Promise<Product | null>;

  /** List all active products for a tenant */
  listProducts(tenantId: string): Promise<Product[]>;
}
