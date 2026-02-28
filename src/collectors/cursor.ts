import { BaseCollector, type UsageEvent, type RateLimitStatus, type ToolName } from './base.js';

/**
 * Cursor AI collector — STUBBED
 *
 * Cursor's local data format is not publicly documented.
 * Known paths:
 *   macOS:   ~/Library/Application Support/Cursor/
 *   Linux:   ~/.config/Cursor/
 *   Windows: %APPDATA%/Cursor/
 *
 * TODO: Reverse-engineer Cursor's local storage format.
 * Likely SQLite or LevelDB. Community contributions welcome.
 * See: https://github.com/rogueagi/tokenomics/issues (label: collector:new)
 */
export class CursorCollector extends BaseCollector {
  readonly tool: ToolName = 'cursor';

  async detect(): Promise<boolean> {
    // Stubbed: always returns false until format is reverse-engineered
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
