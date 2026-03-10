/**
 * LLM Tool Definitions
 *
 * Tools that the LLM can call during response generation.
 * These map to provider interface methods.
 */

export const LLM_TOOLS = {
  check_inventory: {
    name: 'check_inventory',
    description: 'Check stock availability for a product. Use when customer asks about product availability or pricing.',
    parameters: {
      type: 'object',
      properties: {
        product_query: {
          type: 'string',
          description: 'Product name, SKU, or search query',
        },
      },
      required: ['product_query'],
    },
  },

  get_order_status: {
    name: 'get_order_status',
    description: 'Look up order status and tracking information. Use when customer asks about their order.',
    parameters: {
      type: 'object',
      properties: {
        order_number: {
          type: 'string',
          description: 'Order number or ID',
        },
      },
      required: ['order_number'],
    },
  },

  search_knowledge_base: {
    name: 'search_knowledge_base',
    description: 'Search the knowledge base for FAQ answers, policies, and product information.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query',
        },
      },
      required: ['query'],
    },
  },

  escalate_to_human: {
    name: 'escalate_to_human',
    description: 'Escalate the conversation to a human agent. Use when you cannot confidently answer or the customer requests it.',
    parameters: {
      type: 'object',
      properties: {
        reason: {
          type: 'string',
          description: 'Reason for escalation',
        },
      },
      required: ['reason'],
    },
  },
} as const;
