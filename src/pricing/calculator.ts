import { type ModelPricing } from './models.js';

export interface TokenCounts {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
}

export function calculateTokenCost(counts: TokenCounts, pricing: ModelPricing): number {
  const inputCost = (counts.inputTokens * pricing.input) / 1_000_000;
  const outputCost = (counts.outputTokens * pricing.output) / 1_000_000;
  const cacheWriteCost =
    ((counts.cacheWriteTokens ?? 0) * (pricing.cacheWrite ?? pricing.input)) / 1_000_000;
  const cacheReadCost =
    ((counts.cacheReadTokens ?? 0) * (pricing.cacheRead ?? pricing.input)) / 1_000_000;

  return inputCost + outputCost + cacheWriteCost + cacheReadCost;
}
