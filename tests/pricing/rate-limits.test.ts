import { describe, it, expect } from 'vitest';
import { RateLimitTracker } from '../../src/pricing/rate-limits.js';

describe('RateLimitTracker', () => {
  it('tracks current status after update', () => {
    const tracker = new RateLimitTracker();
    tracker.update('claude-code', 50, 100, '5h-window');

    const status = tracker.getStatus('claude-code');
    expect(status).not.toBeNull();
    expect(status!.tool).toBe('claude-code');
    expect(status!.currentUsage).toBe(50);
    expect(status!.maxUsage).toBe(100);
    expect(status!.percentUsed).toBe(50);
  });

  it('returns null for unknown tools', () => {
    const tracker = new RateLimitTracker();
    expect(tracker.getStatus('unknown')).toBeNull();
  });

  it('returns all statuses', () => {
    const tracker = new RateLimitTracker();
    tracker.update('claude-code', 30, 100, '5h-window');
    tracker.update('cursor', 200, 500, 'credits');

    const all = tracker.getAllStatuses();
    expect(all).toHaveLength(2);
  });

  it('calculates percent used correctly', () => {
    const tracker = new RateLimitTracker();
    tracker.update('claude-code', 80, 100, '5h-window');

    const status = tracker.getStatus('claude-code');
    expect(status!.percentUsed).toBe(80);
  });

  it('handles zero max gracefully', () => {
    const tracker = new RateLimitTracker();
    tracker.update('test', 5, 0, 'unknown');

    const status = tracker.getStatus('test');
    expect(status!.percentUsed).toBe(0);
  });
});
