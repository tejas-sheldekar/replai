/**
 * Adapter Template
 *
 * Use this as a starting point when writing a new adapter for Phase 2
 * (MongoDB, Shopify, custom API, etc.)
 *
 * Steps:
 * 1. Copy this file to a new directory under adapters/
 * 2. Implement the interface methods
 * 3. Register the adapter in the ProviderRegistry
 * 4. Add the adapter name to the TenantProviderConfig type
 *
 * See docs/provider-guide.md for detailed instructions.
 */

import type { IInventoryProvider } from '../../interfaces/inventory.provider';
import type { Product, StockInfo } from '@replai/shared';

/**
 * Example: Custom API Inventory Adapter
 *
 * Connects to an external REST API for inventory data.
 * Useful for enterprise clients who have their own inventory system.
 */
export class CustomApiInventoryAdapter implements IInventoryProvider {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(connectionConfig: Record<string, unknown>) {
    this.baseUrl = connectionConfig.baseUrl as string;
    this.apiKey = connectionConfig.apiKey as string;
  }

  async getStock(_tenantId: string, _productId: string): Promise<StockInfo | null> {
    // TODO: Implement API call to external inventory system
    throw new Error('Not implemented: getStock');
  }

  async searchProducts(_tenantId: string, _query: string): Promise<Product[]> {
    throw new Error('Not implemented: searchProducts');
  }

  async updateStock(
    _tenantId: string,
    _productId: string,
    _quantity: number,
    _operation: 'set' | 'adjust',
    _updatedBy: string,
  ): Promise<void> {
    throw new Error('Not implemented: updateStock');
  }

  async getLowStockItems(
    _tenantId: string,
    _threshold?: number,
  ): Promise<(Product & { quantity: number })[]> {
    throw new Error('Not implemented: getLowStockItems');
  }

  async getProduct(_tenantId: string, _productId: string): Promise<Product | null> {
    throw new Error('Not implemented: getProduct');
  }

  async listProducts(_tenantId: string): Promise<Product[]> {
    throw new Error('Not implemented: listProducts');
  }
}
