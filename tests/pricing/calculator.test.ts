import { describe, it, expect } from 'vitest';
import { calculateTokenCost } from '../../src/pricing/calculator.js';
import { normalizeModelId, lookupPricing, PRICING } from '../../src/pricing/models.js';

describe('calculateTokenCost', () => {
  it('calculates cost for input and output tokens', () => {
    const pricing = { input: 15.0, output: 75.0, updated: '2025-01-01' };
    const cost = calculateTokenCost({ inputTokens: 1000, outputTokens: 500 }, pricing);
    // (1000 * 15 / 1M) + (500 * 75 / 1M) = 0.015 + 0.0375 = 0.0525
    expect(cost).toBeCloseTo(0.0525, 4);
  });

  it('includes cache write and read costs', () => {
    const pricing = { input: 15.0, output: 75.0, cacheWrite: 18.75, cacheRead: 1.5, updated: '2025-01-01' };
    const cost = calculateTokenCost(
      { inputTokens: 100, outputTokens: 50, cacheWriteTokens: 500, cacheReadTokens: 2000 },
      pricing,
    );
    // input: 100 * 15 / 1M = 0.0015
    // output: 50 * 75 / 1M = 0.00375
    // cacheWrite: 500 * 18.75 / 1M = 0.009375
    // cacheRead: 2000 * 1.5 / 1M = 0.003
    expect(cost).toBeCloseTo(0.0015 + 0.00375 + 0.009375 + 0.003, 6);
  });

  it('falls back to input price when cache prices missing', () => {
    const pricing = { input: 3.0, output: 15.0, updated: '2025-01-01' };
    const cost = calculateTokenCost(
      { inputTokens: 100, outputTokens: 50, cacheWriteTokens: 1000, cacheReadTokens: 5000 },
      pricing,
    );
    // cacheWrite uses input price: 1000 * 3 / 1M = 0.003
    // cacheRead uses input price: 5000 * 3 / 1M = 0.015
    const expected = (100 * 3) / 1e6 + (50 * 15) / 1e6 + (1000 * 3) / 1e6 + (5000 * 3) / 1e6;
    expect(cost).toBeCloseTo(expected, 6);
  });

  it('returns 0 for zero tokens', () => {
    const pricing = { input: 15.0, output: 75.0, updated: '2025-01-01' };
    const cost = calculateTokenCost({ inputTokens: 0, outputTokens: 0 }, pricing);
    expect(cost).toBe(0);
  });
});

describe('normalizeModelId', () => {
  it('strips date suffix from Claude model IDs', () => {
    expect(normalizeModelId('claude-opus-4-5-20251101')).toBe('claude-opus-4-5');
    expect(normalizeModelId('claude-sonnet-4-20250514')).toBe('claude-sonnet-4');
    expect(normalizeModelId('claude-opus-4-1-20250805')).toBe('claude-opus-4-1');
    expect(normalizeModelId('claude-sonnet-4-5-20250514')).toBe('claude-sonnet-4-5');
  });

  it('leaves IDs without date suffix unchanged', () => {
    expect(normalizeModelId('claude-opus-4-6')).toBe('claude-opus-4-6');
    expect(normalizeModelId('gpt-4o')).toBe('gpt-4o');
    expect(normalizeModelId('o1-mini')).toBe('o1-mini');
  });
});

describe('lookupPricing', () => {
  it('finds pricing for known models', () => {
    const pricing = lookupPricing('claude-opus-4-6');
    expect(pricing).not.toBeNull();
    expect(pricing!.input).toBe(15.0);
    expect(pricing!.output).toBe(75.0);
  });

  it('finds pricing via normalized ID', () => {
    const pricing = lookupPricing('claude-opus-4-5-20251101');
    expect(pricing).not.toBeNull();
    expect(pricing!.input).toBe(15.0);
  });

  it('returns null for unknown models', () => {
    expect(lookupPricing('unknown-model-v99')).toBeNull();
  });
});
