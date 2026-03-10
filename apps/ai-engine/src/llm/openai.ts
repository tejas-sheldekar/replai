/**
 * OpenAI LLM Client
 *
 * Fallback LLM provider. Used when Claude API is unavailable.
 */

import OpenAI from 'openai';

export interface OpenAIResponse {
  text: string;
  confidence: number;
  tokensUsed: number;
}

export class OpenAIClient {
  private readonly client: OpenAI;
  private readonly defaultModel: string;

  constructor(config: { apiKey: string; defaultModel?: string }) {
    this.client = new OpenAI({ apiKey: config.apiKey });
    this.defaultModel = config.defaultModel ?? 'gpt-4o-mini';
  }

  async generateResponse(params: {
    systemPrompt: string;
    userMessage: string;
    additionalContext?: string;
    model?: string;
    maxTokens?: number;
  }): Promise<OpenAIResponse> {
    const response = await this.client.chat.completions.create({
      model: params.model ?? this.defaultModel,
      max_tokens: params.maxTokens ?? 500,
      messages: [
        { role: 'system', content: params.systemPrompt },
        {
          role: 'user',
          content: params.additionalContext
            ? `${params.additionalContext}\n\n---\nCustomer message: ${params.userMessage}`
            : params.userMessage,
        },
      ],
    });

    const text = response.choices[0]?.message?.content ?? '';
    const confidence = this.extractConfidence(text);

    return {
      text: this.cleanResponse(text),
      confidence,
      tokensUsed: (response.usage?.total_tokens ?? 0),
    };
  }

  private extractConfidence(text: string): number {
    const match = text.match(/\[confidence:\s*([\d.]+)\]/i);
    if (match?.[1]) {
      const score = parseFloat(match[1]);
      if (score >= 0 && score <= 1) return score;
    }
    return 0.7;
  }

  private cleanResponse(text: string): string {
    return text.replace(/\[confidence:\s*[\d.]+\]/gi, '').trim();
  }
}
