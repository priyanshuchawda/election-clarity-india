/**
 * Cost tracking for Gemini models
 * Prices as of early 2024 (approximate, should be updated regularly)
 */

export interface ModelUsage {
  inputTokens: number;
  outputTokens: number;
  costUSD: number;
}

export interface ModelPricing {
  inputCostPerMillion: number;
  outputCostPerMillion: number;
}

const PRICING: Record<string, ModelPricing> = {
  "gemini-3-flash-preview": {
    inputCostPerMillion: 0.075,
    outputCostPerMillion: 0.30,
  },
  "gemini-2.5-flash": {
    inputCostPerMillion: 0.10,
    outputCostPerMillion: 0.40,
  },
  "default": {
    inputCostPerMillion: 0.10,
    outputCostPerMillion: 0.40,
  }
};

export function calculateCost(model: string, usage: { inputTokens: number; outputTokens: number }): number {
  const pricing = PRICING[model] || PRICING["default"];
  const inputCost = (usage.inputTokens / 1_000_000) * pricing.inputCostPerMillion;
  const outputCost = (usage.outputTokens / 1_000_000) * pricing.outputCostPerMillion;
  return inputCost + outputCost;
}

export class CostTracker {
  private totalUsage: Record<string, ModelUsage> = {};

  recordUsage(model: string, usage: { inputTokens: number; outputTokens: number }) {
    const cost = calculateCost(model, usage);
    
    if (!this.totalUsage[model]) {
      this.totalUsage[model] = { inputTokens: 0, outputTokens: 0, costUSD: 0 };
    }

    this.totalUsage[model].inputTokens += usage.inputTokens;
    this.totalUsage[model].outputTokens += usage.outputTokens;
    this.totalUsage[model].costUSD += cost;
  }

  getTotalUsage() {
    return this.totalUsage;
  }

  getTotalCost(): number {
    return Object.values(this.totalUsage).reduce((sum, u) => sum + u.costUSD, 0);
  }

  reset() {
    this.totalUsage = {};
  }
}

export const globalCostTracker = new CostTracker();
