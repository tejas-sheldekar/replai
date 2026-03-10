/**
 * Prompt Manager
 *
 * Loads versioned prompt templates from the database.
 * Supports tenant-specific overrides: checks for tenant template first,
 * falls back to system default.
 */

import type { PrismaClient } from '@prisma/client';

export class PromptManager {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Get a prompt template by name, with tenant override support.
   * Priority: tenant-specific → system default
   */
  async getTemplate(name: string, tenantId?: string): Promise<string | null> {
    // Try tenant-specific first
    if (tenantId) {
      const tenantTemplate = await this.prisma.promptTemplate.findFirst({
        where: { name, tenantId, isActive: true },
        orderBy: { version: 'desc' },
      });
      if (tenantTemplate) return tenantTemplate.template;
    }

    // Fall back to system default (tenantId = null)
    const systemTemplate = await this.prisma.promptTemplate.findFirst({
      where: { name, tenantId: null, isActive: true },
      orderBy: { version: 'desc' },
    });

    return systemTemplate?.template ?? null;
  }

  /**
   * Render a template by substituting variables.
   * Variables are in {{variable_name}} format.
   */
  renderTemplate(template: string, variables: Record<string, string>): string {
    let rendered = template;
    for (const [key, value] of Object.entries(variables)) {
      rendered = rendered.replaceAll(`{{${key}}}`, value);
    }
    return rendered;
  }
}
