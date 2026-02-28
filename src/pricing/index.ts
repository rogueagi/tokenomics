import { PRICING, normalizeModelId, lookupPricing, type ModelPricing } from './models.js';
import { calculateTokenCost, type TokenCounts } from './calculator.js';

export class PricingEngine {
  calculateCost(event: TokenCounts & { model: string }): number {
    const pricing = lookupPricing(event.model);
    if (!pricing) return 0;
    return calculateTokenCost(event, pricing);
  }

  getModelPricing(modelId: string): ModelPricing | null {
    return lookupPricing(modelId);
  }

  getAllModels(): string[] {
    return Object.keys(PRICING);
  }

  normalizeModel(modelId: string): string {
    return normalizeModelId(modelId);
  }
}

export { PRICING, normalizeModelId, lookupPricing, calculateTokenCost };
export type { ModelPricing, TokenCounts };
