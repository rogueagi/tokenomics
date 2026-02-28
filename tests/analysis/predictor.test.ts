import { describe, it, expect } from 'vitest';
import { predictRateLimits } from '../../src/analysis/predictor.js';
import { type UsageEvent } from '../../src/collectors/base.js';
import { v4 as uuidv4 } from 'uuid';

describe('predictRateLimits', () => {
  it('returns empty for no events', () => {
    expect(predictRateLimits([])).toEqual([]);
  });

  it('returns empty for too few events', () => {
    const events: UsageEvent[] = [
      {
        id: uuidv4(),
        sessionId: 's1',
        timestamp: new Date(),
        tool: 'claude-code',
        model: 'm',
        inputTokens: 100,
        outputTokens: 50,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        cost: 0.1,
      },
    ];
    expect(predictRateLimits(events)).toEqual([]);
  });

  it('produces predictions for sufficient data', () => {
    const now = Date.now();
    const events: UsageEvent[] = Array.from({ length: 20 }, (_, i) => ({
      id: uuidv4(),
      sessionId: 's1',
      timestamp: new Date(now - (20 - i) * 60_000), // 1 per minute
      tool: 'claude-code' as const,
      model: 'claude-opus-4-6',
      inputTokens: 100,
      outputTokens: 50,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      cost: 0.1,
    }));

    const predictions = predictRateLimits(events, 5);
    expect(predictions.length).toBeGreaterThan(0);
    expect(predictions[0].tool).toBe('claude-code');
    expect(predictions[0].currentVelocity).toBeGreaterThan(0);
    expect(predictions[0].estimatedTimeToLimit).toBeGreaterThan(0);
  });
});
