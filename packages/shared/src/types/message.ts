/**
 * @replai/shared — Unified Message Types
 *
 * Defines the normalized message schema used across all channels.
 * Every inbound message (WhatsApp, Instagram, Email, Web) is transformed
 * into this unified format before processing.
 */

import { z } from 'zod';
import { Channel } from '../constants/channels';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const MessageType = {
  TEXT: 'text',
  IMAGE: 'image',
  DOCUMENT: 'document',
  VOICE: 'voice',
  VIDEO: 'video',
  LOCATION: 'location',
  STICKER: 'sticker',
} as const;

export type MessageType = (typeof MessageType)[keyof typeof MessageType];

export const SenderType = {
  CUSTOMER: 'customer',
  AI: 'ai',
  AGENT: 'agent',
} as const;

export type SenderType = (typeof SenderType)[keyof typeof SenderType];

// ---------------------------------------------------------------------------
// Unified Message Schema (Zod for runtime validation)
// ---------------------------------------------------------------------------

export const UnifiedMessageSchema = z.object({
  /** Channel the message arrived on */
  channel: z.nativeEnum(Channel),

  /** Tenant this message belongs to */
  tenantId: z.string().uuid(),

  /** Customer's phone number (E.164 format) or email */
  senderPhone: z.string().min(1),

  /** Customer's display name (if available from channel) */
  senderName: z.string().optional(),

  /** Text content of the message */
  messageText: z.string().optional(),

  /** URL to attached media (image, document, voice note) */
  mediaUrl: z.string().url().optional(),

  /** MIME type of attached media */
  mediaType: z.string().optional(),

  /** Type of message */
  messageType: z.enum(['text', 'image', 'document', 'voice', 'video', 'location', 'sticker']).default('text'),

  /** Timestamp when the message was sent (ISO 8601) */
  timestamp: z.string().datetime(),

  /** Channel-specific message ID for deduplication */
  externalMessageId: z.string().min(1),
});

export type UnifiedMessage = z.infer<typeof UnifiedMessageSchema>;

// ---------------------------------------------------------------------------
// Stored Message (after persisting to DB)
// ---------------------------------------------------------------------------

export interface StoredMessage {
  id: string;
  conversationId: string;
  tenantId: string;
  senderType: SenderType;
  content: string | null;
  mediaUrl: string | null;
  mediaType: string | null;
  messageType: MessageType;
  externalMessageId: string | null;
  aiIntent: string | null;
  aiConfidence: number | null;
  tokensUsed: number | null;
  createdAt: Date;
}
