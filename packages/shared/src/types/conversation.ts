/**
 * @replai/shared — Conversation Types
 *
 * Defines conversation states, modes, and related types.
 * The mode system (ai/agent/assist) is central to how Replai manages
 * the handoff between AI and human agents.
 */

import { Channel } from '../constants/channels';
import { ConversationMode, ConversationStatus } from '../constants/modes';

// ---------------------------------------------------------------------------
// Conversation
// ---------------------------------------------------------------------------

export interface Conversation {
  id: string;
  tenantId: string;
  customerPhone: string;
  customerName: string | null;
  channel: Channel;
  mode: ConversationMode;
  status: ConversationStatus;
  assignedUserId: string | null;
  aiConfidenceAvg: number | null;
  messageCount: number;
  firstMessageAt: Date;
  lastMessageAt: Date;
  resolvedAt: Date | null;
  resolvedBy: string | null;
}

// ---------------------------------------------------------------------------
// Conversation Context (maintained per conversation for AI)
// ---------------------------------------------------------------------------

export interface ConversationContext {
  id: string;
  conversationId: string;
  /** RAG document IDs used in recent responses */
  ragDocsUsed: string[];
  /** Product IDs queried during this conversation */
  inventoryItemsQueried: string[];
  /** Chronological list of detected intents */
  intentHistory: Array<{
    intent: string;
    confidence: number;
    timestamp: string;
  }>;
  /** Rolling summary of conversation so far (cost optimization — avoids feeding full history to LLM) */
  rollingSummary: string;
  updatedAt: Date;
}

// ---------------------------------------------------------------------------
// Conversation Filters (for API queries)
// ---------------------------------------------------------------------------

export interface ConversationFilters {
  status?: ConversationStatus;
  channel?: Channel;
  mode?: ConversationMode;
  assignedUserId?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  page?: number;
  limit?: number;
}
