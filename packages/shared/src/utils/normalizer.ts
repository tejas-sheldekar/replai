/**
 * @replai/shared — Message Normalizer
 *
 * Transforms channel-specific webhook payloads into the unified message schema.
 * Each channel has its own payload format; this module provides per-channel
 * normalizers that produce a consistent UnifiedMessage.
 */

import { Channel } from '../constants/channels';
import type { UnifiedMessage } from '../types/message';

// ---------------------------------------------------------------------------
// WhatsApp (Meta Cloud API) Normalizer
// ---------------------------------------------------------------------------

interface WhatsAppWebhookMessage {
  from: string;
  id: string;
  timestamp: string;
  type: string;
  text?: { body: string };
  image?: { id: string; mime_type: string; caption?: string };
  document?: { id: string; mime_type: string; filename?: string; caption?: string };
  audio?: { id: string; mime_type: string };
  video?: { id: string; mime_type: string; caption?: string };
  contacts?: Array<{ profile: { name: string } }>;
}

interface WhatsAppWebhookPayload {
  entry: Array<{
    changes: Array<{
      value: {
        metadata: { phone_number_id: string };
        contacts?: Array<{ profile: { name: string }; wa_id: string }>;
        messages?: WhatsAppWebhookMessage[];
      };
    }>;
  }>;
}

export function normalizeWhatsAppMessage(
  payload: WhatsAppWebhookPayload,
  tenantId: string,
): UnifiedMessage | null {
  const entry = payload.entry?.[0];
  const change = entry?.changes?.[0];
  const value = change?.value;
  const message = value?.messages?.[0];

  if (!message) return null;

  const contact = value.contacts?.[0];
  const senderName = contact?.profile?.name ?? undefined;

  // Map WhatsApp message types to our unified types
  const typeMap: Record<string, UnifiedMessage['messageType']> = {
    text: 'text',
    image: 'image',
    document: 'document',
    audio: 'voice',
    video: 'video',
    sticker: 'sticker',
    location: 'location',
  };

  const messageType = typeMap[message.type] ?? 'text';

  // Extract text content based on message type
  let messageText: string | undefined;
  let mediaUrl: string | undefined;
  let mediaType: string | undefined;

  switch (message.type) {
    case 'text':
      messageText = message.text?.body;
      break;
    case 'image':
      messageText = message.image?.caption;
      mediaType = message.image?.mime_type;
      // Media URL will be resolved by downloading from Meta's API using the media ID
      mediaUrl = undefined; // Set after media download in worker
      break;
    case 'document':
      messageText = message.document?.caption ?? message.document?.filename;
      mediaType = message.document?.mime_type;
      break;
    case 'audio':
      mediaType = message.audio?.mime_type;
      break;
    case 'video':
      messageText = message.video?.caption;
      mediaType = message.video?.mime_type;
      break;
  }

  return {
    channel: Channel.WHATSAPP,
    tenantId,
    senderPhone: message.from,
    senderName,
    messageText,
    mediaUrl,
    mediaType,
    messageType,
    timestamp: new Date(parseInt(message.timestamp, 10) * 1000).toISOString(),
    externalMessageId: message.id,
  };
}

// ---------------------------------------------------------------------------
// Instagram (Meta Graph API) Normalizer
// ---------------------------------------------------------------------------

interface InstagramWebhookPayload {
  entry: Array<{
    messaging: Array<{
      sender: { id: string };
      recipient: { id: string };
      timestamp: number;
      message: {
        mid: string;
        text?: string;
        attachments?: Array<{
          type: string;
          payload: { url: string };
        }>;
      };
    }>;
  }>;
}

export function normalizeInstagramMessage(
  payload: InstagramWebhookPayload,
  tenantId: string,
): UnifiedMessage | null {
  const entry = payload.entry?.[0];
  const messaging = entry?.messaging?.[0];

  if (!messaging?.message) return null;

  const attachment = messaging.message.attachments?.[0];

  return {
    channel: Channel.INSTAGRAM,
    tenantId,
    senderPhone: messaging.sender.id, // Instagram uses page-scoped IDs, not phone numbers
    messageText: messaging.message.text,
    mediaUrl: attachment?.payload?.url,
    mediaType: attachment?.type,
    messageType: attachment ? 'image' : 'text',
    timestamp: new Date(messaging.timestamp).toISOString(),
    externalMessageId: messaging.message.mid,
  };
}

// ---------------------------------------------------------------------------
// Email (SendGrid Inbound Parse) Normalizer
// ---------------------------------------------------------------------------

interface EmailInboundPayload {
  from: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
  sender_ip?: string;
  envelope: string;
  attachments?: string;
  /** Unique message ID from email headers */
  'message-id'?: string;
}

export function normalizeEmailMessage(
  payload: EmailInboundPayload,
  tenantId: string,
): UnifiedMessage | null {
  if (!payload.from || !payload.text) return null;

  // Extract email address from "Name <email>" format
  const emailMatch = payload.from.match(/<([^>]+)>/) ?? [null, payload.from];
  const senderEmail = emailMatch[1] ?? payload.from;
  const senderName = payload.from.replace(/<[^>]+>/, '').trim() || undefined;

  // Combine subject and body
  const messageText = payload.subject
    ? `[${payload.subject}]\n${payload.text}`
    : payload.text;

  return {
    channel: Channel.EMAIL,
    tenantId,
    senderPhone: senderEmail, // Using senderPhone field for email address
    senderName,
    messageText,
    messageType: 'text',
    timestamp: new Date().toISOString(),
    externalMessageId: payload['message-id'] ?? `email_${Date.now()}_${senderEmail}`,
  };
}
