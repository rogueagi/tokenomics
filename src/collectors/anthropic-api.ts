import { BaseCollector, type UsageEvent, type RateLimitStatus, type ToolName } from './base.js';
import { loadConfig } from '../utils/config.js';
import { log } from '../utils/logger.js';

/**
 * Anthropic API direct usage collector.
 * Polls Anthropic's usage endpoint with user-provided API key.
 */
export class AnthropicApiCollector extends BaseCollector {
  readonly tool: ToolName = 'anthropic-api';
  private stopped = false;

  async detect(): Promise<boolean> {
    const config = loadConfig();
    return config.tools.anthropic_api.enabled && !!config.tools.anthropic_api.api_key;
  }

  async *collect(): AsyncGenerator<UsageEvent> {
    const config = loadConfig();
    const apiKey = config.tools.anthropic_api.api_key;
    if (!apiKey) return;

    log.debug('Anthropic API collector active — polling usage endpoint');

    // Poll every 60 seconds
    while (!this.stopped) {
      try {
        // Anthropic usage API is not publicly documented for per-request granularity.
        // This is a placeholder for when a usage endpoint becomes available.
        // For now, this collector works best when paired with Claude Code collector
        // which captures per-request data from JSONL logs.
        log.debug('Anthropic API usage poll (endpoint TBD)');
      } catch (err) {
        log.debug(`Anthropic API poll error: ${err}`);
      }

      await this.sleep(60_000);
    }
  }

  async getRateLimitStatus(): Promise<RateLimitStatus | null> {
    // Could parse rate limit headers from API responses
    return null;
  }

  stop(): void {
    this.stopped = true;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
