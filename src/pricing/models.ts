export interface ModelPricing {
  input: number;
  output: number;
  cacheWrite?: number;
  cacheRead?: number;
  updated: string;
}

export const PRICING: Record<string, ModelPricing> = {
  // Claude 4.6
  'claude-opus-4-6': { input: 15.0, output: 75.0, cacheWrite: 18.75, cacheRead: 1.5, updated: '2025-09-01' },
  'claude-sonnet-4-6': { input: 3.0, output: 15.0, cacheWrite: 3.75, cacheRead: 0.3, updated: '2025-09-01' },
  // Claude 4.5
  'claude-opus-4-5': { input: 15.0, output: 75.0, cacheWrite: 18.75, cacheRead: 1.5, updated: '2025-04-01' },
  'claude-sonnet-4-5': { input: 3.0, output: 15.0, cacheWrite: 3.75, cacheRead: 0.3, updated: '2025-04-01' },
  'claude-haiku-4-5': { input: 0.8, output: 4.0, cacheWrite: 1.0, cacheRead: 0.08, updated: '2025-04-01' },
  // Claude 4
  'claude-opus-4': { input: 15.0, output: 75.0, cacheWrite: 18.75, cacheRead: 1.5, updated: '2025-05-01' },
  'claude-sonnet-4': { input: 3.0, output: 15.0, cacheWrite: 3.75, cacheRead: 0.3, updated: '2025-05-01' },
  // Claude 4.1
  'claude-opus-4-1': { input: 15.0, output: 75.0, cacheWrite: 18.75, cacheRead: 1.5, updated: '2025-08-01' },
  'claude-sonnet-4-1': { input: 3.0, output: 15.0, cacheWrite: 3.75, cacheRead: 0.3, updated: '2025-08-01' },
  // Claude 3.5
  'claude-sonnet-3-5': { input: 3.0, output: 15.0, cacheWrite: 3.75, cacheRead: 0.3, updated: '2024-10-01' },
  'claude-haiku-3-5': { input: 0.8, output: 4.0, cacheWrite: 1.0, cacheRead: 0.08, updated: '2024-10-01' },
  // Claude 3
  'claude-opus-3': { input: 15.0, output: 75.0, cacheWrite: 18.75, cacheRead: 1.5, updated: '2024-03-01' },
  'claude-sonnet-3': { input: 3.0, output: 15.0, updated: '2024-03-01' },
  'claude-haiku-3': { input: 0.25, output: 1.25, cacheWrite: 0.3, cacheRead: 0.03, updated: '2024-03-01' },
  // GPT-4o
  'gpt-4o': { input: 2.5, output: 10.0, updated: '2024-11-01' },
  'gpt-4o-mini': { input: 0.15, output: 0.6, updated: '2024-07-01' },
  // GPT-4
  'gpt-4-turbo': { input: 10.0, output: 30.0, updated: '2024-04-01' },
  'gpt-4': { input: 30.0, output: 60.0, updated: '2023-03-01' },
  // GPT-3.5
  'gpt-3.5-turbo': { input: 0.5, output: 1.5, updated: '2024-01-01' },
  // o-series
  'o1': { input: 15.0, output: 60.0, updated: '2024-12-01' },
  'o1-mini': { input: 3.0, output: 12.0, updated: '2024-09-01' },
  'o1-pro': { input: 150.0, output: 600.0, updated: '2024-12-01' },
  'o3-mini': { input: 1.1, output: 4.4, updated: '2025-01-01' },
};

/**
 * Strip date suffixes from Claude model IDs.
 * e.g. "claude-sonnet-4-20250514" -> "claude-sonnet-4"
 *      "claude-opus-4-5-20251101" -> "claude-opus-4-5"
 *      "claude-opus-4-1-20250805" -> "claude-opus-4-1"
 */
export function normalizeModelId(modelId: string): string {
  return modelId.replace(/-\d{8}$/, '');
}

export function lookupPricing(modelId: string): ModelPricing | null {
  const normalized = normalizeModelId(modelId);
  return PRICING[normalized] ?? null;
}
