# Provider/Adapter Guide

## Overview

Replai uses the **Provider Pattern** (also called Adapter Pattern) to abstract all business data access behind TypeScript interfaces. This means the AI orchestration engine and API routes never directly query a specific database — they call provider methods, and the Provider Registry resolves the correct adapter at runtime.

## Why This Pattern?

1. **Phase 2 enterprise clients** may have their own databases (MongoDB, MySQL) or APIs (Shopify, custom ERPs)
2. **Testability** — mock providers in tests without touching the database
3. **Clean separation** — core logic doesn't know (or care) about storage backends

## Existing Interfaces

| Interface | File | Methods |
|-----------|------|---------|
| `IInventoryProvider` | `packages/providers/src/interfaces/inventory.provider.ts` | `getStock`, `searchProducts`, `updateStock`, `getLowStockItems` |
| `IOrderProvider` | `packages/providers/src/interfaces/order.provider.ts` | `getOrderById`, `getOrderByNumber`, `getCustomerOrders` |
| `ICustomerProvider` | `packages/providers/src/interfaces/customer.provider.ts` | `getCustomerProfile`, `getConversationHistory` |
| `IChannelProvider` | `packages/providers/src/interfaces/channel.provider.ts` | `sendMessage`, `sendTemplate`, `verifyWebhookSignature` |

## Writing a New Adapter

1. Copy the template from `packages/providers/src/adapters/_template/adapter.template.ts`
2. Implement all interface methods
3. Register the adapter in `packages/providers/src/registry.ts`
4. Add the adapter name to the `AdapterName` type in `packages/shared/src/types/tenant.ts`
5. Test with a tenant configured to use the new adapter

## Provider Registry

The `ProviderRegistry` (`packages/providers/src/registry.ts`) resolves tenant config → adapter instance. It caches adapter instances per tenant.

```typescript
const provider = registry.resolveInventoryProvider(tenantProviderConfig);
const stock = await provider.getStock(tenantId, productId);
```
