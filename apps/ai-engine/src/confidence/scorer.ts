/**
 * Confidence Scorer
 *
 * Calculates final confidence score by combining:
 * - AI self-rated confidence
 * - Intent classification confidence
 * - Context signals (repeat questions, sentiment)
 */

export class ConfidenceScorer {
  /**
   * Calculate a combined confidence score.
   * Weights: AI self-rating (60%) + intent confidence (30%) + context signals (10%)
   */
  calculate(params: {
    aiConfidence: number;
    intentConfidence: number;
    isRepeatQuestion: boolean;
    hasNegativeSentiment: boolean;
  }): number {
    let score =
      params.aiConfidence * 0.6 +
      params.intentConfidence * 0.3 +
      0.1; // Base context score

    // Penalties
    if (params.isRepeatQuestion) {
      score -= 0.15; // Repeat questions reduce confidence
    }

    if (params.hasNegativeSentiment) {
      score -= 0.1; // Negative sentiment reduces confidence
    }

    // Clamp to [0, 1]
    return Math.max(0, Math.min(1, score));
  }
}
