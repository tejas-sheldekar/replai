/**
 * AI Orchestrator — THE CORE IP
 *
 * Main entry point for AI processing. Receives a normalized message
 * and returns an AI response with confidence scoring.
 *
 * Pipeline:
 * 1. Load conversation context (rolling summary + intent history)
 * 2. Classify intent (lightweight LLM call)
 * 3. Route based on intent:
 *    - inventory_query → search products / check stock
 *    - order_status → look up order
 *    - faq → RAG retrieval
 *    - escalate → create escalation
 *    - general/complaint → RAG + full LLM response
 * 4. Build prompt with context, RAG results, tool results
 * 5. Call primary LLM with tool use
 * 6. Score confidence
 * 7. Confidence gate: escalate or respond
 * 8. Update rolling context
 */

import type { PrismaClient } from '@prisma/client';
import type { UnifiedMessage, AiResponse, TenantAiConfig } from '@replai/shared';
import type { IInventoryProvider, IOrderProvider } from '@replai/providers';
import { IntentClassifier } from './intent/classifier';
import { ConfidenceGate } from './confidence/gate';
import { ContextManager } from './context/manager';
import { LLMRouter } from './llm/router';

export interface OrchestratorConfig {
  prisma: PrismaClient;
  inventoryProvider: IInventoryProvider;
  orderProvider: IOrderProvider;
  anthropicApiKey?: string;
  openaiApiKey?: string;
  defaultModel: string;
  intentModel: string;
  fallbackModel: string;
}

export class AiOrchestrator {
  private readonly intentClassifier: IntentClassifier;
  private readonly confidenceGate: ConfidenceGate;
  private readonly contextManager: ContextManager;
  private readonly llmRouter: LLMRouter;
  private readonly prisma: PrismaClient;
  private readonly inventoryProvider: IInventoryProvider;
  private readonly orderProvider: IOrderProvider;

  constructor(config: OrchestratorConfig) {
    this.prisma = config.prisma;
    this.inventoryProvider = config.inventoryProvider;
    this.orderProvider = config.orderProvider;

    this.intentClassifier = new IntentClassifier({
      anthropicApiKey: config.anthropicApiKey,
      model: config.intentModel,
    });

    this.confidenceGate = new ConfidenceGate();

    this.contextManager = new ContextManager(config.prisma);

    this.llmRouter = new LLMRouter({
      anthropicApiKey: config.anthropicApiKey,
      openaiApiKey: config.openaiApiKey,
      defaultModel: config.defaultModel,
      fallbackModel: config.fallbackModel,
    });
  }

  /**
   * Process an inbound customer message and generate an AI response.
   *
   * This is the main entry point called by the message processor worker.
   */
  async processMessage(
    tenantId: string,
    conversationId: string,
    message: UnifiedMessage,
    aiConfig: TenantAiConfig,
  ): Promise<AiResponse> {
    const startTime = Date.now();
    const toolsCalled: string[] = [];
    const ragDocsUsed: string[] = [];

    try {
      // Step 1: Load conversation context
      const context = await this.contextManager.loadContext(conversationId);

      // Step 2: Classify intent
      const classification = await this.intentClassifier.classify(
        message.messageText ?? '',
        context?.rollingSummary,
      );
      toolsCalled.push('intent_classifier');

      // Step 3: Execute intent-specific actions
      let additionalContext = '';

      switch (classification.intent) {
        case 'inventory_query': {
          const query = classification.entities.product_name ?? message.messageText ?? '';
          const products = await this.inventoryProvider.searchProducts(tenantId, query);
          toolsCalled.push('search_products');

          if (products.length > 0) {
            additionalContext = `Available products:\n${products.map((p) => `- ${p.name} (SKU: ${p.sku}) - ₹${p.price}`).join('\n')}`;
          } else {
            additionalContext = `No products found matching "${query}"`;
          }
          break;
        }

        case 'order_status': {
          const orderNumber = classification.entities.order_number;
          if (orderNumber) {
            const order = await this.orderProvider.getOrderByNumber(tenantId, orderNumber);
            toolsCalled.push('get_order_status');

            if (order) {
              additionalContext = `Order ${order.orderNumber}: Status = ${order.status}, Total = ₹${order.totalAmount}`;
              if (order.trackingUrl) {
                additionalContext += `, Tracking: ${order.trackingUrl}`;
              }
            } else {
              additionalContext = `No order found with number "${orderNumber}"`;
            }
          }
          break;
        }

        case 'faq': {
          // TODO: RAG retrieval from pgvector
          // const ragResults = await this.ragRetriever.search(tenantId, message.messageText);
          // ragDocsUsed.push(...ragResults.map(r => r.id));
          // additionalContext = ragResults.map(r => r.answer).join('\n');
          break;
        }

        case 'escalate': {
          return {
            responseText: aiConfig.customSystemPrompt
              ? 'Let me connect you with our team for better assistance. 🙏'
              : 'I understand you\'d like to speak with our team. Let me connect you right away. 🙏',
            confidence: 0,
            intent: classification.intent,
            shouldEscalate: true,
            escalationReason: 'manual',
            tokensUsed: 0,
            toolsCalled: ['intent_classifier'],
            ragDocsUsed: [],
            processingTimeMs: Date.now() - startTime,
          };
        }

        case 'greeting': {
          return {
            responseText: 'Hello! 👋 How can I help you today?',
            confidence: 0.95,
            intent: classification.intent,
            shouldEscalate: false,
            escalationReason: null,
            tokensUsed: 0,
            toolsCalled: ['intent_classifier'],
            ragDocsUsed: [],
            processingTimeMs: Date.now() - startTime,
          };
        }

        case 'thank_you': {
          return {
            responseText: 'You\'re welcome! 😊 Is there anything else I can help you with?',
            confidence: 0.95,
            intent: classification.intent,
            shouldEscalate: false,
            escalationReason: null,
            tokensUsed: 0,
            toolsCalled: ['intent_classifier'],
            ragDocsUsed: [],
            processingTimeMs: Date.now() - startTime,
          };
        }

        default:
          break;
      }

      // Step 4: Generate response via LLM
      const llmResponse = await this.llmRouter.generateResponse({
        message: message.messageText ?? '',
        intent: classification.intent,
        additionalContext,
        rollingSummary: context?.rollingSummary ?? '',
        aiConfig,
      });
      toolsCalled.push('llm_response');

      // Step 5: Confidence gate
      const gateResult = this.confidenceGate.evaluate(
        llmResponse.confidence,
        aiConfig.escalationThreshold,
        classification,
        context,
      );

      // Step 6: Update context
      await this.contextManager.updateContext(conversationId, {
        intent: classification.intent,
        confidence: llmResponse.confidence,
        ragDocsUsed,
        toolsCalled,
        messageText: message.messageText ?? '',
        responseText: llmResponse.text,
      });

      return {
        responseText: llmResponse.text,
        confidence: llmResponse.confidence,
        intent: classification.intent,
        shouldEscalate: gateResult.shouldEscalate,
        escalationReason: gateResult.reason,
        tokensUsed: llmResponse.tokensUsed,
        toolsCalled,
        ragDocsUsed,
        processingTimeMs: Date.now() - startTime,
      };
    } catch (error) {
      console.error('AI Orchestrator error:', error);

      // Fail safe: escalate on error
      return {
        responseText: 'I apologize, I\'m having trouble processing your request. Let me connect you with our team. 🙏',
        confidence: 0,
        intent: 'general',
        shouldEscalate: true,
        escalationReason: 'low_confidence',
        tokensUsed: 0,
        toolsCalled,
        ragDocsUsed,
        processingTimeMs: Date.now() - startTime,
      };
    }
  }
}
