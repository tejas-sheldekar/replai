/**
 * @replai/shared — Tenant Types
 *
 * Multi-tenancy is non-negotiable. These types define tenant configuration,
 * AI settings, and provider configs that control how each tenant's instance behaves.
 */

// ---------------------------------------------------------------------------
// Tenant AI Configuration
// ---------------------------------------------------------------------------

export interface TenantAiConfig {
  /** AI response tone: professional, friendly, casual */
  tone: 'professional' | 'friendly' | 'casual';
  /** Primary language for responses */
  language: string;
  /** Supported languages (for multilingual support — Hindi/Hinglish from day one) */
  supportedLanguages: string[];
  /** Confidence threshold below which responses are escalated (0-1, default 0.6) */
  escalationThreshold: number;
  /** Custom system prompt appended to base system prompt */
  customSystemPrompt: string | null;
  /** Maximum tokens for AI responses */
  maxResponseTokens: number;
  /** Enable/disable specific intents */
  enabledIntents: string[];
}

// ---------------------------------------------------------------------------
// Store Hours
// ---------------------------------------------------------------------------

export interface StoreHours {
  /** ISO day of week (1=Monday, 7=Sunday) → { open, close } in 24h format */
  schedule: Record<string, { open: string; close: string } | null>;
  /** Timezone (IANA format, e.g. 'Asia/Kolkata') */
  timezone: string;
  /** Message to send outside store hours */
  offHoursMessage: string | null;
}

// ---------------------------------------------------------------------------
// Tenant
// ---------------------------------------------------------------------------

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: 'free' | 'starter' | 'growth' | 'enterprise';
  whatsappPhoneNumber: string | null;
  whatsappPhoneNumberId: string | null;
  managementBotLinkedPhone: string | null;
  aiConfig: TenantAiConfig;
  storeHours: StoreHours | null;
  createdAt: Date;
  updatedAt: Date;
}

// ---------------------------------------------------------------------------
// Tenant Provider Config
// ---------------------------------------------------------------------------

export type ProviderType = 'inventory' | 'order' | 'customer';
export type AdapterName = 'postgres' | 'mongodb' | 'shopify_api' | 'custom_api';

export interface TenantProviderConfig {
  id: string;
  tenantId: string;
  providerType: ProviderType;
  adapterName: AdapterName;
  /** Encrypted connection config (DB URI, API keys, etc.) */
  connectionConfig: Record<string, unknown>;
  isActive: boolean;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// User (tenant team member)
// ---------------------------------------------------------------------------

export type UserRole = 'owner' | 'agent' | 'viewer';

export interface User {
  id: string;
  tenantId: string;
  phone: string;
  email: string | null;
  name: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}
