/**
 * Customer Provider Interface
 *
 * Defines the contract for accessing customer data and conversation history.
 * Default implementation: PostgresCustomerAdapter.
 */

export interface CustomerProfile {
  phone: string;
  name: string | null;
  totalConversations: number;
  lastContactedAt: Date | null;
  preferredLanguage: string | null;
  tags: string[];
}

export interface CustomerPreferences {
  language?: string;
  tags?: string[];
}

export interface ICustomerProvider {
  /** Get customer profile by phone number */
  getCustomerProfile(tenantId: string, phone: string): Promise<CustomerProfile | null>;

  /** Get conversation history summary for a customer */
  getConversationHistory(
    tenantId: string,
    phone: string,
    limit?: number,
  ): Promise<
    Array<{
      conversationId: string;
      channel: string;
      status: string;
      messageCount: number;
      lastMessageAt: Date;
    }>
  >;

  /** Update customer preferences */
  updateCustomerPreferences(
    tenantId: string,
    phone: string,
    prefs: CustomerPreferences,
  ): Promise<void>;
}
