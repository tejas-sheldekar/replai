/**
 * @replai/shared — Intent Types
 *
 * Intent classification is the first step in the AI pipeline.
 * The classifier determines the customer's intent, which routes
 * the message to the appropriate handler (inventory lookup, FAQ, etc.)
 */

// ---------------------------------------------------------------------------
// Intent Categories
// ---------------------------------------------------------------------------

export const Intent = {
  INVENTORY_QUERY: 'inventory_query',
  FAQ: 'faq',
  ORDER_STATUS: 'order_status',
  COMPLAINT: 'complaint',
  GENERAL: 'general',
  ESCALATE: 'escalate',
  GREETING: 'greeting',
  THANK_YOU: 'thank_you',
} as const;

export type Intent = (typeof Intent)[keyof typeof Intent];

// ---------------------------------------------------------------------------
// Classification Result
// ---------------------------------------------------------------------------

export interface IntentClassification {
  /** Primary detected intent */
  intent: Intent;
  /** Confidence score for the classification (0-1) */
  confidence: number;
  /** Secondary/alternative intents if detected */
  alternatives: Array<{ intent: Intent; confidence: number }>;
  /** Extracted entities (product names, order IDs, phone numbers, etc.) */
  entities: Record<string, string>;
}

// ---------------------------------------------------------------------------
// AI Response
// ---------------------------------------------------------------------------

export interface AiResponse {
  /** The response text to send to the customer */
  responseText: string;
  /** Confidence score for this response (0-1) */
  confidence: number;
  /** Detected intent */
  intent: Intent;
  /** Whether this should be escalated to a human agent */
  shouldEscalate: boolean;
  /** Reason for escalation (if applicable) */
  escalationReason: string | null;
  /** LLM tokens used for this response */
  tokensUsed: number;
  /** Tools/providers called during response generation */
  toolsCalled: string[];
  /** RAG documents used for context */
  ragDocsUsed: string[];
  /** Processing time in milliseconds */
  processingTimeMs: number;
}

// ---------------------------------------------------------------------------
// Escalation Reasons
// ---------------------------------------------------------------------------

export const EscalationReason = {
  LOW_CONFIDENCE: 'low_confidence',
  NEGATIVE_SENTIMENT: 'negative_sentiment',
  REPEAT_QUESTION: 'repeat_question',
  KEYWORD_TRIGGER: 'keyword_trigger',
  MANUAL: 'manual',
} as const;

export type EscalationReason = (typeof EscalationReason)[keyof typeof EscalationReason];
