# Collectors

Collectors are the core abstraction that lets tokenomics track usage from different AI tools. Each collector implements the `BaseCollector` interface.

## Architecture

```
src/collectors/
├── base.ts          # BaseCollector abstract class + UsageEvent schema
├── index.ts         # Collector registry + detectActiveCollectors()
├── claude-code.ts   # Claude Code log parser
├── cursor.ts        # Cursor (stubbed)
├── copilot.ts       # GitHub Copilot (stubbed)
├── anthropic-api.ts # Direct Anthropic API polling
├── openai-api.ts    # Direct OpenAI API polling
└── generic-proxy.ts # HTTP proxy collector (stubbed)
```

## BaseCollector Interface

Every collector must extend `BaseCollector` and implement four methods:

```typescript
abstract class BaseCollector {
  abstract tool: string;
  abstract detect(): Promise<boolean>;
  abstract collect(): AsyncGenerator<UsageEvent>;
  abstract getRateLimitStatus(): Promise<RateLimitStatus | null>;
  abstract stop(): void;
}
```

- **`detect()`** — Returns `true` if this tool is installed and has data to collect.
- **`collect()`** — An async generator that yields `UsageEvent` objects as they are discovered.
- **`getRateLimitStatus()`** — Returns current rate limit info for the tool, or `null` if not available.
- **`stop()`** — Cleans up file watchers, timers, and other resources.

## UsageEvent Schema

```typescript
interface UsageEvent {
  id: string;
  sessionId: string;
  timestamp: Date;
  tool: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  cost: number;
  metadata?: Record<string, unknown>;
}
```

## Writing a New Collector

1. Create `src/collectors/your-tool.ts`
2. Extend `BaseCollector`
3. Implement all required methods
4. Register in `src/collectors/index.ts`
5. Add tests in `tests/collectors/your-tool.test.ts`
6. Update the README supported tools table

### Example

```typescript
import { BaseCollector, type UsageEvent, type RateLimitStatus } from './base.js';

export class YourToolCollector extends BaseCollector {
  tool = 'your-tool';

  async detect(): Promise<boolean> {
    // Check if the tool is installed / has data
    return false;
  }

  async *collect(): AsyncGenerator<UsageEvent> {
    // Yield usage events as they are discovered
  }

  async getRateLimitStatus(): Promise<RateLimitStatus | null> {
    return null;
  }

  stop(): void {
    // Clean up watchers, timers, etc.
  }
}
```

## Existing Collectors

### Claude Code (`claude-code.ts`)

**Status:** Fully implemented

Parses Claude Code's local session logs stored in `~/.claude/`. Reads both:
- `stats-cache.json` for aggregate model usage data
- `projects/*/[session-id].jsonl` for per-message granular usage

Model IDs in logs have date suffixes (e.g., `claude-opus-4-5-20251101`) that are normalized for pricing lookup.

Uses `chokidar` to watch for new JSONL entries in real time.

### Cursor (`cursor.ts`)

**Status:** Stubbed — `detect()` returns `false`

Cursor's local data format is not publicly documented. The collector skeleton is ready and will be implemented once the format is reverse-engineered.

Data paths:
- macOS: `~/Library/Application Support/Cursor/`
- Linux: `~/.config/Cursor/`
- Windows: `%APPDATA%/Cursor/`

### GitHub Copilot (`copilot.ts`)

**Status:** Stubbed — `detect()` returns `false`

Planned to read from VS Code extension data or GitHub API.

### Anthropic API (`anthropic-api.ts`)

**Status:** Placeholder with polling loop

Polls the Anthropic usage endpoint with a user-provided API key. Requires `anthropic_api.enabled: true` and a valid `api_key` in config.

### OpenAI API (`openai-api.ts`)

**Status:** Placeholder with polling loop

Polls the OpenAI usage endpoint with a user-provided API key. Requires `openai_api.enabled: true` and a valid `api_key` in config.

### Generic Proxy (`generic-proxy.ts`)

**Status:** Stubbed — Phase 4 community feature

Optional local HTTP proxy that intercepts requests to AI APIs. Opt-in only with clearly documented privacy implications.
