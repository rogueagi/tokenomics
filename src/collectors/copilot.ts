import { BaseCollector, type UsageEvent, type RateLimitStatus, type ToolName } from './base.js';

/**
 * GitHub Copilot collector — STUBBED
 *
 * Copilot usage data is available via GitHub's API for enterprise customers.
 * Individual usage is harder to track locally.
 *
 * Potential data sources:
 *   - VS Code extension telemetry (opt-in)
 *   - GitHub API: GET /orgs/{org}/copilot/usage (enterprise only)
 *   - Local VS Code extension storage
 *
 * TODO: Implement Copilot collection. Community contributions welcome.
 * See: https://github.com/rogueagi/tokenomics/issues (label: collector:new)
 */
export class CopilotCollector extends BaseCollector {
  readonly tool: ToolName = 'copilot';

  async detect(): Promise<boolean> {
    // Stubbed: always returns false until implementation is ready
    return false;
  }

  async *collect(): AsyncGenerator<UsageEvent> {
    // No-op: not yet implemented
  }

  async getRateLimitStatus(): Promise<RateLimitStatus | null> {
    return null;
  }

  stop(): void {
    // No-op
  }
}
