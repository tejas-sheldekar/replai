/**
 * @replai/shared — Channel Constants
 *
 * Supported communication channels. Every inbound message is tagged
 * with its source channel and normalized into the unified message schema.
 */

export const Channel = {
  WHATSAPP: 'whatsapp',
  INSTAGRAM: 'instagram',
  EMAIL: 'email',
  WEB: 'web',
} as const;

export type Channel = (typeof Channel)[keyof typeof Channel];

/** Display labels for channels (used in dashboard UI) */
export const ChannelLabels: Record<Channel, string> = {
  [Channel.WHATSAPP]: 'WhatsApp',
  [Channel.INSTAGRAM]: 'Instagram',
  [Channel.EMAIL]: 'Email',
  [Channel.WEB]: 'Web Chat',
};
