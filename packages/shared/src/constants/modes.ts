/**
 * @replai/shared — Conversation Mode & Status Constants
 *
 * The mode system controls whether AI auto-responds, a human has taken over,
 * or AI suggests replies for human approval. This is the core handoff mechanism.
 *
 * Mode transitions:
 *   - New conversation → 'ai' (default)
 *   - Low confidence / escalation → mode stays 'ai', conversation status → 'escalated'
 *   - Agent clicks "Take Over" → mode → 'agent'
 *   - Agent clicks "AI Assist" → mode → 'assist'
 *   - Agent clicks "Back to AI" → mode → 'ai'
 *   - Conversation resolved → mode resets to 'ai', status → 'resolved'
 *   - Agent sends manual reply via dashboard → mode auto-flips to 'agent'
 */

export const ConversationMode = {
  /** AI auto-responds to customer messages */
  AI: 'ai',
  /** Human agent has taken over — AI stops auto-responding */
  AGENT: 'agent',
  /** AI generates suggested replies, agent approves/edits before sending */
  ASSIST: 'assist',
} as const;

export type ConversationMode = (typeof ConversationMode)[keyof typeof ConversationMode];

export const ConversationStatus = {
  ACTIVE: 'active',
  RESOLVED: 'resolved',
  ESCALATED: 'escalated',
} as const;

export type ConversationStatus = (typeof ConversationStatus)[keyof typeof ConversationStatus];

export const EscalationStatus = {
  PENDING: 'pending',
  CLAIMED: 'claimed',
  RESOLVED: 'resolved',
} as const;

export type EscalationStatus = (typeof EscalationStatus)[keyof typeof EscalationStatus];
