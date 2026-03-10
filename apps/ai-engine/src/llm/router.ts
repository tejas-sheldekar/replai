/**
 * LLM Router
 *
 * Routes requests to the primary LLM (Claude) or fallback (OpenAI)
 * based on availability. Handles retries and failover.
 */

import { ClaudeClient} from './claude';
import { OpenAIClient } from './openai';
import type { TenantAiConfig } from '@replai/shared';

export interface LLMRouterConfig {
  anthropicApiKey?: string;
  openaiApiKey?: string;
  defaultModel: string;
  fallbackModel: string;
}

export interface LLMResponse {
  text: string;
  confidence: number;
  tokensUsed: number;
  provider: 'claude' | 'openai';
}

export class LLMRouter {
  private readonly claudeClient?: ClaudeClient;
  private readonly openaiClient?: OpenAIClient;

  constructor(config: LLMRouterConfig) {
    if (config.anthropicApiKey) {
      this.claudeClient = new ClaudeClient({
        apiKey: config.anthropicApiKey,
        defaultModel: config.defaultModel,
      });
    }

    if (config.openaiApiKey) {
      this.openaiClient = new OpenAIClient({
        apiKey: config.openaiApiKey,
        defaultModel: config.fallbackModel,
      });
    }
  }

  /**
   * Generate a response using the best available LLM.
   * Tries Claude first, falls back to OpenAI on failure.
   */
  async generateResponse(params: {
    message: string;
    intent: string;
    additionalContext: string;
    rollingSummary: string;
    aiConfig: TenantAiConfig;
  }): Promise<LLMResponse> {
    const systemPrompt = this.buildSystemPrompt(params.aiConfig, params.rollingSummary);

    // Try primary (Claude) first
    if (this.claudeClient) {
      try {
        const response = await this.claudeClient.generateResponse({
          systemPrompt,
          userMessage: params.message,
          additionalContext: params.additionalContext || undefined,
          maxTokens: params.aiConfig.maxResponseTokens,
        });

        return { ...response, provider: 'claude' };
      } catch (error) {
        console.error('Claude API failed, trying fallback:', error);
      }
    }

    // Fallback to OpenAI
    if (this.openaiClient) {
      try {
        const response = await this.openaiClient.generateResponse({
          systemPrompt,
          userMessage: params.message,
          additionalContext: params.additionalContext || undefined,
          maxTokens: params.aiConfig.maxResponseTokens,
        });

        return { ...response, provider: 'openai' };
      } catch (error) {
        console.error('OpenAI API also failed:', error);
      }
    }

    // Both failed — return error response
    throw new Error('All LLM providers unavailable');
  }

  /** Build the system prompt with tenant-specific configuration */
  private buildSystemPrompt(aiConfig: TenantAiConfig, rollingSummary: string): string {
    let prompt = `You are a customer support assistant. 
Tone: ${aiConfig.tone}
Language: Respond primarily in ${aiConfig.language}. If the customer writes in Hindi or Hinglish, respond in the same language.

At the end of your response, include a confidence score in this format: [confidence: X.X]
where X.X is a number between 0 and 1 indicating how confident you are in your response.
- 0.9+ = Very confident, clear answer
- 0.7-0.9 = Fairly confident
- 0.5-0.7 = Uncertain, may need human review
- Below 0.5 = Cannot answer confidently

Guidelines:
- Be helpful and concise
- Never make up information
- If unsure, say so and rate your confidence low`;

    if (aiConfig.customSystemPrompt) {
      prompt += `\n\nAdditional instructions: ${aiConfig.customSystemPrompt}`;
    }

    if (rollingSummary) {
      prompt += `\n\nConversation summary so far: ${rollingSummary}`;
    }

    return prompt;
  }
}
