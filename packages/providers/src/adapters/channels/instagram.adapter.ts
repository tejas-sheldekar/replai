/**
 * Instagram Channel Adapter
 *
 * Sends DMs via Meta Graph API (Instagram Messaging).
 * Webhook verification uses the same HMAC-SHA256 pattern as WhatsApp.
 */

import crypto from 'crypto';
import type {
  IChannelProvider,
  SendMessageOptions,
  SendMessageResult,
  SendTemplateOptions,
} from '../../interfaces/channel.provider';

export class InstagramAdapter implements IChannelProvider {
  private readonly accessToken: string;
  private readonly pageId: string;
  private readonly appSecret: string;
  private readonly apiVersion = 'v21.0';
  private readonly baseUrl = 'https://graph.facebook.com';

  constructor(config: {
    accessToken: string;
    pageId: string;
    appSecret: string;
  }) {
    this.accessToken = config.accessToken;
    this.pageId = config.pageId;
    this.appSecret = config.appSecret;
  }

  async sendMessage(options: SendMessageOptions): Promise<SendMessageResult> {
    try {
      const url = `${this.baseUrl}/${this.apiVersion}/${this.pageId}/messages`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipient: { id: options.to },
          message: options.mediaUrl
            ? { attachment: { type: 'image', payload: { url: options.mediaUrl } } }
            : { text: options.text ?? '' },
        }),
      });

      if (!response.ok) {
        const error = await response.json() as { error?: { message?: string } };
        return {
          success: false,
          error: `Instagram API error: ${error?.error?.message ?? response.statusText}`,
        };
      }

      const data = await response.json() as { message_id?: string };
      return { success: true, externalMessageId: data.message_id };
    } catch (error) {
      return {
        success: false,
        error: `Instagram send failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  async sendTemplate(_options: SendTemplateOptions): Promise<SendMessageResult> {
    // Instagram doesn't support template messages
    return { success: false, error: 'Instagram does not support template messages' };
  }

  verifyWebhookSignature(payload: Buffer | string, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', this.appSecret)
      .update(typeof payload === 'string' ? payload : payload)
      .digest('hex');
    return `sha256=${expectedSignature}` === signature;
  }
}
