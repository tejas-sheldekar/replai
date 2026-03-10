/**
 * WhatsApp Channel Adapter
 *
 * Sends messages via Meta Cloud API. Handles both regular messages
 * and template messages. Verifies webhook signatures using HMAC-SHA256.
 *
 * Key implementation notes:
 * - Customer-initiated service messages are FREE (24-hour window)
 * - Business-initiated templates cost ₹0.13-₹0.88 per message in India
 * - WhatsApp Coexistence: client keeps their Business App active alongside our API
 */

import crypto from 'crypto';
import type {
  IChannelProvider,
  SendMessageOptions,
  SendMessageResult,
  SendTemplateOptions,
} from '../../interfaces/channel.provider';

export class WhatsAppAdapter implements IChannelProvider {
  private readonly accessToken: string;
  private readonly phoneNumberId: string;
  private readonly appSecret: string;
  private readonly apiVersion = 'v21.0';
  private readonly baseUrl = 'https://graph.facebook.com';

  constructor(config: {
    accessToken: string;
    phoneNumberId: string;
    appSecret: string;
  }) {
    this.accessToken = config.accessToken;
    this.phoneNumberId = config.phoneNumberId;
    this.appSecret = config.appSecret;
  }

  async sendMessage(options: SendMessageOptions): Promise<SendMessageResult> {
    try {
      const url = `${this.baseUrl}/${this.apiVersion}/${this.phoneNumberId}/messages`;

      // Build the message payload based on content type
      const messagePayload = this.buildMessagePayload(options);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: options.to,
          ...messagePayload,
        }),
      });

      if (!response.ok) {
        const error = await response.json() as { error?: { message?: string } };
        return {
          success: false,
          error: `WhatsApp API error: ${error?.error?.message ?? response.statusText}`,
        };
      }

      const data = await response.json() as { messages?: Array<{ id: string }> };

      return {
        success: true,
        externalMessageId: data.messages?.[0]?.id,
      };
    } catch (error) {
      return {
        success: false,
        error: `WhatsApp send failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  async sendTemplate(options: SendTemplateOptions): Promise<SendMessageResult> {
    try {
      const url = `${this.baseUrl}/${this.apiVersion}/${this.phoneNumberId}/messages`;

      const components = Object.entries(options.parameters).map(([_, value], index) => ({
        type: 'body',
        parameters: [{ type: 'text', text: value }],
      }));

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: options.to,
          type: 'template',
          template: {
            name: options.templateName,
            language: { code: options.languageCode },
            components,
          },
        }),
      });

      if (!response.ok) {
        const error = await response.json() as { error?: { message?: string } };
        return {
          success: false,
          error: `WhatsApp template error: ${error?.error?.message ?? response.statusText}`,
        };
      }

      const data = await response.json() as { messages?: Array<{ id: string }> };

      return {
        success: true,
        externalMessageId: data.messages?.[0]?.id,
      };
    } catch (error) {
      return {
        success: false,
        error: `WhatsApp template send failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Verify webhook signature from Meta.
   * Uses HMAC-SHA256 with the App Secret to verify the payload wasn't tampered with.
   */
  verifyWebhookSignature(payload: Buffer | string, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', this.appSecret)
      .update(typeof payload === 'string' ? payload : payload)
      .digest('hex');

    return `sha256=${expectedSignature}` === signature;
  }

  /** Build the message payload based on content type */
  private buildMessagePayload(options: SendMessageOptions): Record<string, unknown> {
    // If there's media, send as media message
    if (options.mediaUrl) {
      const mediaTypeMap: Record<string, string> = {
        'image': 'image',
        'document': 'document',
        'video': 'video',
        'audio': 'audio',
      };
      const whatsappMediaType = mediaTypeMap[options.mediaType ?? 'image'] ?? 'image';

      return {
        type: whatsappMediaType,
        [whatsappMediaType]: {
          link: options.mediaUrl,
          ...(options.text ? { caption: options.text } : {}),
        },
      };
    }

    // Default: text message
    return {
      type: 'text',
      text: {
        body: options.text ?? '',
        preview_url: true,
      },
      ...(options.replyToMessageId
        ? { context: { message_id: options.replyToMessageId } }
        : {}),
    };
  }
}
