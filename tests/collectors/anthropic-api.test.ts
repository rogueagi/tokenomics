import { describe, it, expect } from 'vitest';
import { AnthropicApiCollector } from '../../src/collectors/anthropic-api.js';

describe('AnthropicApiCollector', () => {
  it('detects as inactive when API key is not set', async () => {
    const collector = new AnthropicApiCollector();
    // Config won't have an API key set in test environment
    const detected = await collector.detect();
    expect(detected).toBe(false);
  });

  it('returns null rate limit status', async () => {
    const collector = new AnthropicApiCollector();
    const status = await collector.getRateLimitStatus();
    expect(status).toBeNull();
  });

  it('can be stopped', () => {
    const collector = new AnthropicApiCollector();
    expect(() => collector.stop()).not.toThrow();
  });
});
