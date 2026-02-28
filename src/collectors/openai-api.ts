import { BaseCollector, type UsageEvent, type RateLimitStatus, type ToolName } from './base.js';
import { loadConfig } from '../utils/config.js';
import { log } from '../utils/logger.js';

/**
 * OpenAI API direct usage collector.
 * Polls OpenAI's usage endpoint with user-provided API key.
 */
export class OpenAiApiCollector extends BaseCollector {
  readonly tool: ToolName = 'openai-api';
  private stopped = false;

  async detect(): Promise<boolean> {
    const config = loadConfig();
    return config.tools.openai_api.enabled && !!config.tools.openai_api.api_key;
  }

  async *collect(): AsyncGenerator<UsageEvent> {
    const config = loadConfig();
    const apiKey = config.tools.openai_api.api_key;
    if (!apiKey) return;

    log.debug('OpenAI API collector active — polling usage endpoint');

    while (!this.stopped) {
      try {
        // OpenAI usage API: GET https://api.openai.com/v1/usage
        // Requires organization-level access.
        // Placeholder for future implementation.
        log.debug('OpenAI API usage poll (endpoint TBD)');
      } catch (err) {
        log.debug(`OpenAI API poll error: ${err}`);
      }

      await this.sleep(60_000);
    }
  }

  async getRateLimitStatus(): Promise<RateLimitStatus | null> {
    return null;
  }

  stop(): void {
    this.stopped = true;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
