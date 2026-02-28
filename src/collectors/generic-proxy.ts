import { BaseCollector, type UsageEvent, type RateLimitStatus, type ToolName } from './base.js';

/**
 * Generic HTTP proxy collector — STUBBED (Phase 4 community feature)
 *
 * This collector would run a local HTTP proxy that intercepts
 * requests to AI API endpoints, counting tokens in real-time.
 *
 * This is an advanced, opt-in feature with clear privacy implications
 * that will be documented extensively before implementation.
 *
 * TODO: Phase 4 — implement as community-driven feature.
 */
export class GenericProxyCollector extends BaseCollector {
  readonly tool: ToolName = 'anthropic-api'; // Placeholder, will have its own type

  async detect(): Promise<boolean> {
    return false;
  }

  async *collect(): AsyncGenerator<UsageEvent> {
    // Not implemented
  }

  async getRateLimitStatus(): Promise<RateLimitStatus | null> {
    return null;
  }

  stop(): void {
    // No-op
  }
}
