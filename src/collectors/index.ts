import { BaseCollector } from './base.js';
import { ClaudeCodeCollector } from './claude-code.js';
import { CursorCollector } from './cursor.js';
import { CopilotCollector } from './copilot.js';
import { AnthropicApiCollector } from './anthropic-api.js';
import { OpenAiApiCollector } from './openai-api.js';

const collectors: BaseCollector[] = [
  new ClaudeCodeCollector(),
  new CursorCollector(),
  new CopilotCollector(),
  new AnthropicApiCollector(),
  new OpenAiApiCollector(),
];

export function registerCollector(collector: BaseCollector): void {
  collectors.push(collector);
}

export function getCollectors(): BaseCollector[] {
  return [...collectors];
}

export async function detectActiveCollectors(): Promise<BaseCollector[]> {
  const active: BaseCollector[] = [];
  for (const collector of collectors) {
    if (await collector.detect()) {
      active.push(collector);
    }
  }
  return active;
}
