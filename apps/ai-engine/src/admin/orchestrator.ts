/**
 * Admin Orchestrator
 *
 * Processes commands from the management bot (Number 2).
 * Clients text this bot to update inventory, check analytics,
 * toggle settings, and manage their store.
 */

import type { PrismaClient } from '@prisma/client';
import type { IInventoryProvider } from '@replai/providers';
import { parseAdminCommand, type AdminCommand } from './commands';

export class AdminOrchestrator {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly inventoryProvider: IInventoryProvider,
  ) {}

  /**
   * Process a management bot message.
   * Identifies the command and executes it.
   */
  async processCommand(
    tenantId: string,
    messageText: string,
  ): Promise<string> {
    const command = parseAdminCommand(messageText);

    switch (command.type) {
      case 'inventory_update':
        return this.handleInventoryUpdate(tenantId, command);
      case 'analytics_query':
        return this.handleAnalyticsQuery(tenantId, command);
      case 'config_change':
        return this.handleConfigChange(tenantId, command);
      case 'low_stock':
        return this.handleLowStockCheck(tenantId);
      case 'unknown':
      default:
        return '🤖 I understand these commands:\n' +
          '• "update stock of [product] to [qty]"\n' +
          '• "how many conversations today?"\n' +
          '• "what\'s running low?"\n' +
          '• "set escalation threshold to [0-1]"\n\n' +
          'What would you like to do?';
    }
  }

  private async handleInventoryUpdate(tenantId: string, command: AdminCommand): Promise<string> {
    // TODO: Parse product name and quantity from command
    return '✅ Stock updated! (Implementation in Phase 4)';
  }

  private async handleAnalyticsQuery(tenantId: string, command: AdminCommand): Promise<string> {
    const stats = await this.prisma.conversation.count({
      where: { tenantId, status: 'active' },
    });
    return `📊 You have ${stats} active conversations right now.`;
  }

  private async handleConfigChange(tenantId: string, command: AdminCommand): Promise<string> {
    return '⚙️ Configuration updated! (Implementation in Phase 4)';
  }

  private async handleLowStockCheck(tenantId: string): Promise<string> {
    const items = await this.inventoryProvider.getLowStockItems(tenantId);
    if (items.length === 0) {
      return '✅ All products are well-stocked!';
    }
    const list = items.map((i) => `• ${i.name}: ${i.quantity} remaining`).join('\n');
    return `⚠️ Low stock items:\n${list}`;
  }
}
