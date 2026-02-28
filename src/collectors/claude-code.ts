import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { watch } from 'chokidar';
import { v4 as uuidv4 } from 'uuid';
import { BaseCollector, type UsageEvent, type RateLimitStatus, type ToolName } from './base.js';
import { normalizeModelId, lookupPricing } from '../pricing/models.js';
import { calculateTokenCost } from '../pricing/calculator.js';
import { loadConfig, expandPath } from '../utils/config.js';
import { log } from '../utils/logger.js';

interface ClaudeStatsCache {
  version: number;
  modelUsage: Record<
    string,
    {
      inputTokens: number;
      outputTokens: number;
      cacheReadInputTokens: number;
      cacheCreationInputTokens: number;
    }
  >;
  dailyModelTokens: Array<{
    date: string;
    tokensByModel: Record<string, number>;
  }>;
  dailyActivity: Array<{
    date: string;
    messageCount: number;
    sessionCount: number;
    toolCallCount: number;
  }>;
  totalSessions: number;
  totalMessages: number;
}

interface JournalAssistantMessage {
  type: 'assistant';
  sessionId: string;
  timestamp: string;
  message: {
    model: string;
    usage: {
      input_tokens: number;
      output_tokens: number;
      cache_creation_input_tokens?: number;
      cache_read_input_tokens?: number;
    };
  };
}

export class ClaudeCodeCollector extends BaseCollector {
  readonly tool: ToolName = 'claude-code';
  private watcher: ReturnType<typeof watch> | null = null;
  private stopped = false;
  private processedLines: Map<string, number> = new Map();

  private getClaudeDir(): string {
    const config = loadConfig();
    return expandPath(config.tools.claude_code.log_path);
  }

  async detect(): Promise<boolean> {
    const claudeDir = this.getClaudeDir();
    return fs.existsSync(claudeDir) && fs.existsSync(path.join(claudeDir, 'stats-cache.json'));
  }

  async *collect(): AsyncGenerator<UsageEvent> {
    const claudeDir = this.getClaudeDir();
    log.debug(`Claude Code collector scanning: ${claudeDir}`);

    // First: yield historical events from existing JSONL files
    const projectsDir = path.join(claudeDir, 'projects');
    if (fs.existsSync(projectsDir)) {
      for (const projectName of fs.readdirSync(projectsDir)) {
        const projectPath = path.join(projectsDir, projectName);
        if (!fs.statSync(projectPath).isDirectory()) continue;

        for (const file of fs.readdirSync(projectPath)) {
          if (!file.endsWith('.jsonl')) continue;
          const filePath = path.join(projectPath, file);
          const events = this.parseJsonlFile(filePath);
          for (const event of events) {
            yield event;
          }
        }
      }
    }

    // Then: watch for new JSONL changes
    if (this.stopped) return;

    yield* this.watchForNewEvents(projectsDir);
  }

  private async *watchForNewEvents(projectsDir: string): AsyncGenerator<UsageEvent> {
    if (!fs.existsSync(projectsDir)) return;

    const queue: UsageEvent[] = [];
    let resolve: (() => void) | null = null;

    this.watcher = watch(path.join(projectsDir, '**/*.jsonl'), {
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 },
    });

    this.watcher.on('change', (filePath: string) => {
      const newEvents = this.parseNewLines(filePath);
      if (newEvents.length > 0) {
        queue.push(...newEvents);
        resolve?.();
      }
    });

    this.watcher.on('add', (filePath: string) => {
      const events = this.parseJsonlFile(filePath);
      if (events.length > 0) {
        queue.push(...events);
        resolve?.();
      }
    });

    while (!this.stopped) {
      if (queue.length > 0) {
        yield queue.shift()!;
      } else {
        await new Promise<void>((r) => {
          resolve = r;
          // Also resolve after timeout to check stopped flag
          setTimeout(r, 2000);
        });
      }
    }
  }

  private parseJsonlFile(filePath: string): UsageEvent[] {
    const events: UsageEvent[] = [];
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n').filter((l) => l.trim());
      this.processedLines.set(filePath, lines.length);

      for (const line of lines) {
        const event = this.parseAssistantLine(line);
        if (event) events.push(event);
      }
    } catch {
      log.debug(`Failed to parse JSONL file: ${filePath}`);
    }
    return events;
  }

  private parseNewLines(filePath: string): UsageEvent[] {
    const events: UsageEvent[] = [];
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n').filter((l) => l.trim());
      const previousCount = this.processedLines.get(filePath) ?? 0;
      this.processedLines.set(filePath, lines.length);

      for (let i = previousCount; i < lines.length; i++) {
        const event = this.parseAssistantLine(lines[i]);
        if (event) events.push(event);
      }
    } catch {
      log.debug(`Failed to parse new lines: ${filePath}`);
    }
    return events;
  }

  private parseAssistantLine(line: string): UsageEvent | null {
    try {
      const data = JSON.parse(line);

      // Only process assistant messages with usage data
      if (data.type !== 'assistant' || !data.message?.usage) return null;

      const msg = data as JournalAssistantMessage;
      const usage = msg.message.usage;
      const rawModel = msg.message.model;
      const model = normalizeModelId(rawModel);
      const pricing = lookupPricing(rawModel);

      const inputTokens = usage.input_tokens ?? 0;
      const outputTokens = usage.output_tokens ?? 0;
      const cacheWriteTokens = usage.cache_creation_input_tokens ?? 0;
      const cacheReadTokens = usage.cache_read_input_tokens ?? 0;

      const cost = pricing
        ? calculateTokenCost({ inputTokens, outputTokens, cacheWriteTokens, cacheReadTokens }, pricing)
        : 0;

      return {
        id: uuidv4(),
        sessionId: msg.sessionId ?? 'unknown',
        timestamp: new Date(msg.timestamp),
        tool: 'claude-code',
        model,
        inputTokens,
        outputTokens,
        cacheReadTokens,
        cacheWriteTokens,
        cost,
        metadata: { rawModel },
      };
    } catch {
      return null;
    }
  }

  async getRateLimitStatus(): Promise<RateLimitStatus | null> {
    // Claude Code doesn't expose rate limit data directly in logs.
    // We estimate based on usage volume within the 5-hour window.
    const claudeDir = this.getClaudeDir();
    const statsPath = path.join(claudeDir, 'stats-cache.json');
    if (!fs.existsSync(statsPath)) return null;

    try {
      const stats = JSON.parse(fs.readFileSync(statsPath, 'utf-8')) as ClaudeStatsCache;
      const today = new Date().toISOString().split('T')[0];
      const todayActivity = stats.dailyActivity.find((d) => d.date === today);

      if (!todayActivity) return null;

      // Rough estimate: Claude Pro ~100 Opus messages per 5h window
      const estimatedMax = 100;
      const current = todayActivity.messageCount;
      const percentUsed = Math.min((current / estimatedMax) * 100, 100);

      return {
        tool: 'claude-code',
        limitType: '5h-window-estimate',
        currentUsage: current,
        maxUsage: estimatedMax,
        percentUsed,
        estimatedReset: new Date(Date.now() + 5 * 60 * 60 * 1000),
      };
    } catch {
      return null;
    }
  }

  /** Parse aggregate stats for quick historical overview */
  parseStatsCache(): ClaudeStatsCache | null {
    const claudeDir = this.getClaudeDir();
    const statsPath = path.join(claudeDir, 'stats-cache.json');
    if (!fs.existsSync(statsPath)) return null;

    try {
      return JSON.parse(fs.readFileSync(statsPath, 'utf-8')) as ClaudeStatsCache;
    } catch {
      return null;
    }
  }

  stop(): void {
    this.stopped = true;
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  }
}
