import { type UsageEvent } from '../collectors/base.js';
import { type ModelSpend, type ToolSpend } from '../storage/index.js';

export interface SessionAnalysis {
  totalCost: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCacheReadTokens: number;
  totalCacheWriteTokens: number;
  eventCount: number;
  durationMs: number;
  costByModel: ModelSpend[];
  costByTool: ToolSpend[];
  avgCostPerEvent: number;
  costPerMinute: number;
}

export function analyzeSession(events: UsageEvent[]): SessionAnalysis {
  if (events.length === 0) {
    return {
      totalCost: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      totalCacheReadTokens: 0,
      totalCacheWriteTokens: 0,
      eventCount: 0,
      durationMs: 0,
      costByModel: [],
      costByTool: [],
      avgCostPerEvent: 0,
      costPerMinute: 0,
    };
  }

  const sorted = [...events].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  const durationMs = sorted[sorted.length - 1].timestamp.getTime() - sorted[0].timestamp.getTime();

  let totalCost = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalCacheReadTokens = 0;
  let totalCacheWriteTokens = 0;

  const modelMap = new Map<string, { cost: number; input: number; output: number; count: number }>();
  const toolMap = new Map<string, { cost: number; input: number; output: number; count: number }>();

  for (const event of events) {
    totalCost += event.cost;
    totalInputTokens += event.inputTokens;
    totalOutputTokens += event.outputTokens;
    totalCacheReadTokens += event.cacheReadTokens ?? 0;
    totalCacheWriteTokens += event.cacheWriteTokens ?? 0;

    const m = modelMap.get(event.model) ?? { cost: 0, input: 0, output: 0, count: 0 };
    m.cost += event.cost;
    m.input += event.inputTokens;
    m.output += event.outputTokens;
    m.count++;
    modelMap.set(event.model, m);

    const t = toolMap.get(event.tool) ?? { cost: 0, input: 0, output: 0, count: 0 };
    t.cost += event.cost;
    t.input += event.inputTokens;
    t.output += event.outputTokens;
    t.count++;
    toolMap.set(event.tool, t);
  }

  const costByModel: ModelSpend[] = [...modelMap.entries()]
    .map(([model, data]) => ({
      model,
      totalCost: data.cost,
      totalInputTokens: data.input,
      totalOutputTokens: data.output,
      eventCount: data.count,
    }))
    .sort((a, b) => b.totalCost - a.totalCost);

  const costByTool: ToolSpend[] = [...toolMap.entries()]
    .map(([tool, data]) => ({
      tool,
      totalCost: data.cost,
      totalInputTokens: data.input,
      totalOutputTokens: data.output,
      eventCount: data.count,
    }))
    .sort((a, b) => b.totalCost - a.totalCost);

  const durationMin = durationMs / 60_000;

  return {
    totalCost,
    totalInputTokens,
    totalOutputTokens,
    totalCacheReadTokens,
    totalCacheWriteTokens,
    eventCount: events.length,
    durationMs,
    costByModel,
    costByTool,
    avgCostPerEvent: events.length > 0 ? totalCost / events.length : 0,
    costPerMinute: durationMin > 0 ? totalCost / durationMin : 0,
  };
}
