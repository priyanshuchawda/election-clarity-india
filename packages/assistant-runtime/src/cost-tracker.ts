/**
 * Cost tracking for Gemini models
 * Prices are deliberately centralized so model-chain changes update telemetry
 * cost estimates in one place. Keep these values aligned with the active
 * production model set and cost-governance docs.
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
  "gemini-3.1-flash-lite-preview": {
    inputCostPerMillion: 0.05,
    outputCostPerMillion: 0.2,
  },
  "gemini-3-flash-preview": {
    inputCostPerMillion: 0.075,
    outputCostPerMillion: 0.3,
  },
  "gemini-flash-lite-latest": {
    inputCostPerMillion: 0.05,
    outputCostPerMillion: 0.2,
  },
  default: {
    inputCostPerMillion: 0.1,
    outputCostPerMillion: 0.4,
  },
};

export function calculateCost(
  model: string,
  usage: { inputTokens: number; outputTokens: number },
): number {
  const pricing = PRICING[model] || PRICING["default"];
  const inputCost = (usage.inputTokens / 1_000_000) * pricing.inputCostPerMillion;
  const outputCost = (usage.outputTokens / 1_000_000) * pricing.outputCostPerMillion;
  return Number((inputCost + outputCost).toFixed(12));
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
