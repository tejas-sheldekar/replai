/**
 * Email Channel Adapter
 *
 * Sends emails via SendGrid API. Inbound email parsing is handled
 * by the webhook endpoint, not this adapter.
 */

import crypto from 'crypto';
import type {
  IChannelProvider,
  SendMessageOptions,
  SendMessageResult,
  SendTemplateOptions,
} from '../../interfaces/channel.provider';

export class EmailAdapter implements IChannelProvider {
  private readonly apiKey: string;
  private readonly fromEmail: string;
  private readonly fromName: string;
  private readonly webhookSecret: string;

  constructor(config: {
    apiKey: string;
    fromEmail: string;
    fromName: string;
    webhookSecret: string;
  }) {
    this.apiKey = config.apiKey;
    this.fromEmail = config.fromEmail;
    this.fromName = config.fromName;
    this.webhookSecret = config.webhookSecret;
  }

  async sendMessage(options: SendMessageOptions): Promise<SendMessageResult> {
    try {
      const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: options.to }] }],
          from: { email: this.fromEmail, name: this.fromName },
          subject: 'Re: Your support request',
          content: [
            { type: 'text/plain', value: options.text ?? '' },
            { type: 'text/html', value: `<p>${options.text ?? ''}</p>` },
          ],
        }),
      });

      if (!response.ok) {
        return {
          success: false,
          error: `SendGrid error: ${response.statusText}`,
        };
      }

      // SendGrid returns 202 Accepted with no body
      const messageId = response.headers.get('x-message-id');
      return { success: true, externalMessageId: messageId ?? undefined };
    } catch (error) {
      return {
        success: false,
        error: `Email send failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  async sendTemplate(_options: SendTemplateOptions): Promise<SendMessageResult> {
    // TODO: Implement SendGrid dynamic templates
    return { success: false, error: 'Email templates not yet implemented' };
  }

  verifyWebhookSignature(payload: Buffer | string, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(typeof payload === 'string' ? payload : payload)
      .digest('hex');
    return expectedSignature === signature;
  }
}
