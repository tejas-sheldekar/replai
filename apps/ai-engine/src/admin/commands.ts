/**
 * Admin Bot Commands
 *
 * Parses management bot messages into structured commands.
 */

export interface AdminCommand {
  type: 'inventory_update' | 'analytics_query' | 'config_change' | 'low_stock' | 'unknown';
  params: Record<string, string>;
  rawMessage: string;
}

/**
 * Parse a management bot message into a structured command.
 * Uses keyword matching (will be enhanced with LLM in Phase 4).
 */
export function parseAdminCommand(message: string): AdminCommand {
  const lower = message.toLowerCase().trim();

  // Inventory update patterns
  if (lower.includes('update stock') || lower.includes('set stock') || lower.includes('change quantity')) {
    return { type: 'inventory_update', params: {}, rawMessage: message };
  }

  // Analytics query patterns
  if (
    lower.includes('how many') ||
    lower.includes('conversations') ||
    lower.includes('analytics') ||
    lower.includes('stats') ||
    lower.includes('report')
  ) {
    return { type: 'analytics_query', params: {}, rawMessage: message };
  }

  // Config change patterns
  if (
    lower.includes('set ') ||
    lower.includes('change ') ||
    lower.includes('configure') ||
    lower.includes('threshold')
  ) {
    return { type: 'config_change', params: {}, rawMessage: message };
  }

  // Low stock check
  if (lower.includes('low stock') || lower.includes('running low') || lower.includes('out of stock')) {
    return { type: 'low_stock', params: {}, rawMessage: message };
  }

  return { type: 'unknown', params: {}, rawMessage: message };
}
