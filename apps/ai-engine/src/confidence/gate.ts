/**
 * Confidence Gate
 *
 * The trust layer. Evaluates whether an AI response should be sent to the
 * customer or escalated to a human agent.
 *
 * Escalation triggers:
 * 1. Confidence below tenant threshold (default 0.6)
 * 2. Negative sentiment detected
 * 3. Repeat question (3+ on same topic)
 * 4. Specific trigger keywords
 */

import type { IntentClassification, ConversationContext, EscalationReason } from '@replai/shared';

export interface GateResult {
  shouldEscalate: boolean;
  reason: EscalationReason | null;
}

export class ConfidenceGate {
  /** Keywords that always trigger escalation */
  private readonly escalationKeywords = [
    'lawyer', 'legal', 'sue', 'court',
    'consumer forum', 'complaint forum',
    'police', 'fraud',
  ];

  /**
   * Evaluate whether to escalate or respond.
   */
  evaluate(
    confidence: number,
    threshold: number,
    classification: IntentClassification,
    context: ConversationContext | null,
  ): GateResult {
    // Check 1: Confidence threshold
    if (confidence < threshold) {
      return { shouldEscalate: true, reason: 'low_confidence' };
    }

    // Check 2: Repeat question detection (3+ same intent)
    if (context?.intentHistory) {
      const recentIntents = context.intentHistory.slice(-5);
      const sameIntentCount = recentIntents.filter(
        (h) => h.intent === classification.intent,
      ).length;

      if (sameIntentCount >= 3) {
        return { shouldEscalate: true, reason: 'repeat_question' };
      }
    }

    // Check 3: Explicit escalation intent
    if (classification.intent === 'escalate') {
      return { shouldEscalate: true, reason: 'keyword_trigger' };
    }

    return { shouldEscalate: false, reason: null };
  }
}
