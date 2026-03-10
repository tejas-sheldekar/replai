/**
 * RAG Retriever
 *
 * Performs similarity search against pgvector to find relevant
 * knowledge base entries for a customer query.
 */

import type { PrismaClient } from '@prisma/client';
import { Embedder } from './embedder';

export interface RetrievalResult {
  id: string;
  type: string;
  question: string;
  answer: string;
  similarity: number;
}

export class Retriever {
  private readonly prisma: PrismaClient;
  private readonly embedder: Embedder;
  private readonly topK: number;

  constructor(config: { prisma: PrismaClient; embedder: Embedder; topK?: number }) {
    this.prisma = config.prisma;
    this.embedder = config.embedder;
    this.topK = config.topK ?? 3;
  }

  /**
   * Search for relevant knowledge base entries using vector similarity.
   * Uses pgvector's cosine distance operator (<=>).
   */
  async search(tenantId: string, query: string): Promise<RetrievalResult[]> {
    // Generate embedding for the query
    const queryEmbedding = await this.embedder.embed(query);

    // Perform similarity search using raw SQL (pgvector)
    const results = await this.prisma.$queryRawUnsafe<
      Array<{
        id: string;
        type: string;
        question: string;
        answer: string;
        similarity: number;
      }>
    >(
      `SELECT id, type, question, answer,
              1 - (embedding <=> $1::vector) as similarity
       FROM knowledge_entries
       WHERE tenant_id = $2
         AND is_active = true
         AND embedding IS NOT NULL
       ORDER BY embedding <=> $1::vector
       LIMIT $3`,
      `[${queryEmbedding.join(',')}]`,
      tenantId,
      this.topK,
    );

    return results;
  }
}
