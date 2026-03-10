/**
 * Provider Registry
 *
 * At runtime, reads tenant config and instantiates the correct adapter for each
 * provider type. Core orchestrator code calls registry.resolveInventoryProvider()
 * and gets back an adapter without knowing which backend it talks to.
 *
 * Phase 1: Only PostgreSQL adapters
 * Phase 2: MongoDB, Shopify, custom API adapters
 */

import type { PrismaClient } from '@prisma/client';
import type { TenantProviderConfig } from '@replai/shared';

// Interfaces
import type { IInventoryProvider } from './interfaces/inventory.provider';
import type { IOrderProvider } from './interfaces/order.provider';
import type { ICustomerProvider } from './interfaces/customer.provider';
import type { IChannelProvider } from './interfaces/channel.provider';

// PostgreSQL Adapters (default)
import { PostgresInventoryAdapter } from './adapters/postgres/inventory.adapter';
import { PostgresOrderAdapter } from './adapters/postgres/order.adapter';
import { PostgresCustomerAdapter } from './adapters/postgres/customer.adapter';

// Channel Adapters
import { WhatsAppAdapter } from './adapters/channels/whatsapp.adapter';
import { InstagramAdapter } from './adapters/channels/instagram.adapter';
import { EmailAdapter } from './adapters/channels/email.adapter';

export class ProviderRegistry {
  private readonly prisma: PrismaClient;

  // Cache adapters per tenant to avoid re-creating them on every request
  private inventoryCache = new Map<string, IInventoryProvider>();
  private orderCache = new Map<string, IOrderProvider>();
  private customerCache = new Map<string, ICustomerProvider>();

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  // ---------------------------------------------------------------------------
  // Business Data Providers
  // ---------------------------------------------------------------------------

  resolveInventoryProvider(tenantConfig?: TenantProviderConfig): IInventoryProvider {
    const adapterName = tenantConfig?.adapterName ?? 'postgres';
    const cacheKey = tenantConfig?.tenantId ?? 'default';

    const cached = this.inventoryCache.get(cacheKey);
    if (cached) return cached;

    let adapter: IInventoryProvider;

    switch (adapterName) {
      case 'postgres':
        adapter = new PostgresInventoryAdapter(this.prisma);
        break;
      // Phase 2 adapters:
      // case 'mongodb':
      //   adapter = new MongoInventoryAdapter(tenantConfig!.connectionConfig);
      //   break;
      // case 'shopify_api':
      //   adapter = new ShopifyInventoryAdapter(tenantConfig!.connectionConfig);
      //   break;
      default:
        throw new Error(`Unknown inventory adapter: ${adapterName}. Available: postgres`);
    }

    this.inventoryCache.set(cacheKey, adapter);
    return adapter;
  }

  resolveOrderProvider(tenantConfig?: TenantProviderConfig): IOrderProvider {
    const adapterName = tenantConfig?.adapterName ?? 'postgres';
    const cacheKey = tenantConfig?.tenantId ?? 'default';

    const cached = this.orderCache.get(cacheKey);
    if (cached) return cached;

    let adapter: IOrderProvider;

    switch (adapterName) {
      case 'postgres':
        adapter = new PostgresOrderAdapter(this.prisma);
        break;
      default:
        throw new Error(`Unknown order adapter: ${adapterName}. Available: postgres`);
    }

    this.orderCache.set(cacheKey, adapter);
    return adapter;
  }

  resolveCustomerProvider(tenantConfig?: TenantProviderConfig): ICustomerProvider {
    const adapterName = tenantConfig?.adapterName ?? 'postgres';
    const cacheKey = tenantConfig?.tenantId ?? 'default';

    const cached = this.customerCache.get(cacheKey);
    if (cached) return cached;

    let adapter: ICustomerProvider;

    switch (adapterName) {
      case 'postgres':
        adapter = new PostgresCustomerAdapter(this.prisma);
        break;
      default:
        throw new Error(`Unknown customer adapter: ${adapterName}. Available: postgres`);
    }

    this.customerCache.set(cacheKey, adapter);
    return adapter;
  }

  // ---------------------------------------------------------------------------
  // Channel Providers
  // ---------------------------------------------------------------------------

  resolveChannelProvider(channel: string, config: Record<string, string>): IChannelProvider {
    switch (channel) {
      case 'whatsapp':
        return new WhatsAppAdapter({
          accessToken: config.accessToken ?? '',
          phoneNumberId: config.phoneNumberId ?? '',
          appSecret: config.appSecret ?? '',
        });
      case 'instagram':
        return new InstagramAdapter({
          accessToken: config.accessToken ?? '',
          pageId: config.pageId ?? '',
          appSecret: config.appSecret ?? '',
        });
      case 'email':
        return new EmailAdapter({
          apiKey: config.apiKey ?? '',
          fromEmail: config.fromEmail ?? '',
          fromName: config.fromName ?? '',
          webhookSecret: config.webhookSecret ?? '',
        });
      default:
        throw new Error(`Unknown channel: ${channel}`);
    }
  }

  /** Clear adapter caches (useful for tests or when tenant config changes) */
  clearCache(): void {
    this.inventoryCache.clear();
    this.orderCache.clear();
    this.customerCache.clear();
  }
}
