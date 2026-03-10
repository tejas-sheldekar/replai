/**
 * @replai/providers — Barrel Export
 */

// Interfaces
export type { IInventoryProvider } from './interfaces/inventory.provider';
export type { IOrderProvider } from './interfaces/order.provider';
export type { ICustomerProvider, CustomerProfile, CustomerPreferences } from './interfaces/customer.provider';
export type { IChannelProvider, SendMessageOptions, SendMessageResult, SendTemplateOptions } from './interfaces/channel.provider';

// PostgreSQL Adapters
export { PostgresInventoryAdapter } from './adapters/postgres/inventory.adapter';
export { PostgresOrderAdapter } from './adapters/postgres/order.adapter';
export { PostgresCustomerAdapter } from './adapters/postgres/customer.adapter';

// Channel Adapters
export { WhatsAppAdapter } from './adapters/channels/whatsapp.adapter';
export { InstagramAdapter } from './adapters/channels/instagram.adapter';
export { EmailAdapter } from './adapters/channels/email.adapter';

// Registry
export { ProviderRegistry } from './registry';
