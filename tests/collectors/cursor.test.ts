import { describe, it, expect } from 'vitest';
import { CursorCollector } from '../../src/collectors/cursor.js';

describe('CursorCollector', () => {
  it('should have tool name "cursor"', () => {
    const collector = new CursorCollector();
    expect(collector.tool).toBe('cursor');
  });

  it('should return false for detect() (stubbed)', async () => {
    const collector = new CursorCollector();
    const detected = await collector.detect();
    expect(detected).toBe(false);
  });

  it('should return null for getRateLimitStatus()', async () => {
    const collector = new CursorCollector();
    const status = await collector.getRateLimitStatus();
    expect(status).toBeNull();
  });

  it('should stop without error', () => {
    const collector = new CursorCollector();
    expect(() => collector.stop()).not.toThrow();
  });
});
