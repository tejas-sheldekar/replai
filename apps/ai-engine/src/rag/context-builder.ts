/**
 * RAG Context Builder
 *
 * Assembles retrieved knowledge base results into a formatted
 * context block for injection into the LLM prompt.
 */

import type { RetrievalResult } from './retriever';

export class ContextBuilder {
  /**
   * Format RAG results into a context block for the LLM prompt.
   */
  buildContext(results: RetrievalResult[]): string {
    if (results.length === 0) {
      return '';
    }

    const contextItems = results.map((result, index) => {
      return `[${index + 1}] (${result.type}, relevance: ${(result.similarity * 100).toFixed(0)}%)
Q: ${result.question}
A: ${result.answer}`;
    });

    return `## Relevant Knowledge Base Information\n${contextItems.join('\n\n')}`;
  }
}
