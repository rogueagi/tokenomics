import { describe, it, expect } from 'vitest';
import { generateSuggestions } from '../../src/analysis/optimizer.js';
import { type UsageEvent } from '../../src/collectors/base.js';
import { v4 as uuidv4 } from 'uuid';

function makeEvent(overrides: Partial<UsageEvent> = {}): UsageEvent {
  return {
    id: uuidv4(),
    sessionId: 'sess-1',
    timestamp: new Date(),
    tool: 'claude-code',
    model: 'claude-opus-4-6',
    inputTokens: 1000,
    outputTokens: 500,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    cost: 0.1,
    ...overrides,
  };
}

describe('generateSuggestions', () => {
  it('returns empty for no events', () => {
    expect(generateSuggestions([], 30)).toEqual([]);
  });

  it('suggests model switching when Opus dominates', () => {
    const events = Array.from({ length: 50 }, () =>
      makeEvent({ model: 'claude-opus-4-6', cost: 2.0 }),
    );

    const suggestions = generateSuggestions(events, 30);
    const modelSwitch = suggestions.find((s) => s.category === 'model-switch');
    expect(modelSwitch).toBeDefined();
    expect(modelSwitch!.estimatedMonthlySavings).toBeGreaterThan(0);
  });

  it('suggests prompt length reduction for large prompts', () => {
    const events = [
      ...Array.from({ length: 40 }, () => makeEvent({ inputTokens: 2000, cost: 0.5 })),
      ...Array.from({ length: 5 }, () => makeEvent({ inputTokens: 15000, cost: 3.0 })),
    ];

    const suggestions = generateSuggestions(events, 30);
    const promptLength = suggestions.find((s) => s.category === 'prompt-length');
    expect(promptLength).toBeDefined();
  });

  it('suggests cache utilization when cache hit rate is low', () => {
    const events = Array.from({ length: 30 }, () =>
      makeEvent({ inputTokens: 5000, cacheReadTokens: 100, cost: 1.0 }),
    );

    const suggestions = generateSuggestions(events, 30);
    const cache = suggestions.find((s) => s.category === 'cache-utilization');
    expect(cache).toBeDefined();
  });

  it('sorts suggestions by savings descending', () => {
    const events = Array.from({ length: 50 }, () =>
      makeEvent({ model: 'claude-opus-4-6', inputTokens: 5000, cacheReadTokens: 50, cost: 2.0 }),
    );

    const suggestions = generateSuggestions(events, 30);
    for (let i = 1; i < suggestions.length; i++) {
      expect(suggestions[i].estimatedMonthlySavings).toBeLessThanOrEqual(
        suggestions[i - 1].estimatedMonthlySavings,
      );
    }
  });
});
