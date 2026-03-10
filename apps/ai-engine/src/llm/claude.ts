/**
 * Claude LLM Client
 *
 * Primary LLM provider. Uses Anthropic's Claude API with structured tool use.
 */

import Anthropic from '@anthropic-ai/sdk';
import type { TenantAiConfig } from '@replai/shared';

export interface ClaudeResponse {
  text: string;
  confidence: number;
  tokensUsed: number;
}

export class ClaudeClient {
  private readonly client: Anthropic;
  private readonly defaultModel: string;

  constructor(config: { apiKey: string; defaultModel?: string }) {
    this.client = new Anthropic({ apiKey: config.apiKey });
    this.defaultModel = config.defaultModel ?? 'claude-sonnet-4-20250514';
  }

  async generateResponse(params: {
    systemPrompt: string;
    userMessage: string;
    additionalContext?: string;
    model?: string;
    maxTokens?: number;
  }): Promise<ClaudeResponse> {
    const messages: Anthropic.Messages.MessageParam[] = [
      {
        role: 'user',
        content: params.additionalContext
          ? `${params.additionalContext}\n\n---\nCustomer message: ${params.userMessage}`
          : params.userMessage,
      },
    ];

    const response = await this.client.messages.create({
      model: params.model ?? this.defaultModel,
      max_tokens: params.maxTokens ?? 500,
      system: params.systemPrompt,
      messages,
    });

    // Extract text from response
    const textBlock = response.content.find((block) => block.type === 'text');
    const text = textBlock?.type === 'text' ? textBlock.text : '';

    // Extract confidence from response (AI self-rates in system prompt)
    const confidence = this.extractConfidence(text);

    return {
      text: this.cleanResponse(text),
      confidence,
      tokensUsed: (response.usage?.input_tokens ?? 0) + (response.usage?.output_tokens ?? 0),
    };
  }

  /** Extract confidence score from AI response (expected format: [confidence: 0.X]) */
  private extractConfidence(text: string): number {
    const match = text.match(/\[confidence:\s*([\d.]+)\]/i);
    if (match?.[1]) {
      const score = parseFloat(match[1]);
      if (score >= 0 && score <= 1) return score;
    }
    return 0.7; // Default confidence if not explicitly stated
  }

  /** Remove confidence metadata from the customer-facing response */
  private cleanResponse(text: string): string {
    return text.replace(/\[confidence:\s*[\d.]+\]/gi, '').trim();
  }
}
