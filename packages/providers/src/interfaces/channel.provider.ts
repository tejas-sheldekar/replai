/**
 * Channel Provider Interface
 *
 * Defines the contract for sending messages via a communication channel.
 * Each channel (WhatsApp, Instagram, Email, Web) has its own adapter
 * implementing this interface.
 */

export interface SendMessageOptions {
  /** Recipient identifier (phone number, email, or connection ID) */
  to: string;
  /** Text content */
  text?: string;
  /** Media URL to attach */
  mediaUrl?: string;
  /** Media type (image, document, video, etc.) */
  mediaType?: string;
  /** Reply-to message ID (for threading) */
  replyToMessageId?: string;
}

export interface SendMessageResult {
  /** Whether the message was sent successfully */
  success: boolean;
  /** External message ID from the channel provider */
  externalMessageId?: string;
  /** Error message if failed */
  error?: string;
}

export interface SendTemplateOptions {
  /** Recipient identifier */
  to: string;
  /** Template name (registered with the channel provider) */
  templateName: string;
  /** Template language code */
  languageCode: string;
  /** Template parameters */
  parameters: Record<string, string>;
}

export interface IChannelProvider {
  /** Send a message to a customer */
  sendMessage(options: SendMessageOptions): Promise<SendMessageResult>;

  /** Send a template message (WhatsApp-specific, no-op for other channels) */
  sendTemplate(options: SendTemplateOptions): Promise<SendMessageResult>;

  /** Verify webhook signature for incoming messages */
  verifyWebhookSignature(payload: Buffer | string, signature: string): boolean;
}
