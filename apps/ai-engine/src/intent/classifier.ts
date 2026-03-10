/**
 * Intent Classifier
 *
 * First LLM call in the pipeline — lightweight classification of customer intent.
 * Uses the cheapest model (Haiku) for cost optimization.
 */

import type { IntentClassification, Intent } from '@replai/shared';

export interface IntentClassifierConfig {
  anthropicApiKey?: string;
  model: string;
}

export class IntentClassifier {
  private readonly config: IntentClassifierConfig;

  constructor(config: IntentClassifierConfig) {
    this.config = config;
  }

  /**
   * Classify the intent of a customer message.
   * Uses a lightweight LLM call for fast, cheap classification.
   */
  async classify(
    messageText: string,
    conversationContext?: string,
  ): Promise<IntentClassification> {
    // TODO: Replace with actual Claude API call using the intent classification prompt template
    // For Phase 1 Step 1, use rule-based classification as a placeholder

    const lowerMessage = messageText.toLowerCase();

    // Simple keyword-based classification (will be replaced by LLM in Phase 1 Step 5)
    if (this.matchesPatterns(lowerMessage, ['stock', 'available', 'price', 'product', 'item', 'how much', 'kitna', 'available hai'])) {
      return this.buildResult('inventory_query', 0.8, messageText);
    }

    if (this.matchesPatterns(lowerMessage, ['order', 'tracking', 'delivery', 'shipped', 'status', 'kahan hai', 'where is'])) {
      return this.buildResult('order_status', 0.8, messageText);
    }

    if (this.matchesPatterns(lowerMessage, ['return', 'refund', 'policy', 'cancel', 'exchange'])) {
      return this.buildResult('faq', 0.7, messageText);
    }

    if (this.matchesPatterns(lowerMessage, ['complaint', 'problem', 'issue', 'angry', 'disappointed', 'worst', 'terrible'])) {
      return this.buildResult('complaint', 0.7, messageText);
    }

    if (this.matchesPatterns(lowerMessage, ['human', 'agent', 'real person', 'talk to someone', 'manager'])) {
      return this.buildResult('escalate', 0.9, messageText);
    }

    if (this.matchesPatterns(lowerMessage, ['hi', 'hello', 'hey', 'namaste', 'good morning', 'good evening'])) {
      return this.buildResult('greeting', 0.95, messageText);
    }

    if (this.matchesPatterns(lowerMessage, ['thanks', 'thank you', 'dhanyawad', 'shukriya', 'great'])) {
      return this.buildResult('thank_you', 0.9, messageText);
    }

    return this.buildResult('general', 0.5, messageText);
  }

  private matchesPatterns(message: string, patterns: string[]): boolean {
    return patterns.some((pattern) => message.includes(pattern));
  }

  private buildResult(intent: Intent, confidence: number, messageText: string): IntentClassification {
    return {
      intent,
      confidence,
      alternatives: [],
      entities: this.extractEntities(messageText),
    };
  }

  /** Simple entity extraction (will be replaced by LLM extraction) */
  private extractEntities(messageText: string): Record<string, string> {
    const entities: Record<string, string> = {};

    // Extract order numbers (common patterns: OD123, #123, CC-2024-001)
    const orderMatch = messageText.match(/(?:order\s*(?:#|no\.?|number)?\s*)?([A-Z]{2,}-\d{4}-\d{3,}|OD\d+|#\d{4,})/i);
    if (orderMatch?.[1]) {
      entities.order_number = orderMatch[1];
    }

    // Extract phone numbers
    const phoneMatch = messageText.match(/(\+?\d{10,13})/);
    if (phoneMatch?.[1]) {
      entities.phone_number = phoneMatch[1];
    }

    return entities;
  }
}
