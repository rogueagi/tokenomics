import { type UsageEvent } from '../collectors/base.js';
import { PRICING, normalizeModelId } from '../pricing/models.js';

export interface OptimizationSuggestion {
  title: string;
  description: string;
  estimatedMonthlySavings: number;
  category: 'model-switch' | 'prompt-length' | 'session-management' | 'cache-utilization';
}

export function generateSuggestions(events: UsageEvent[], daysOfData: number): OptimizationSuggestion[] {
  const suggestions: OptimizationSuggestion[] = [];
  if (events.length === 0 || daysOfData === 0) return suggestions;

  const dailyMultiplier = 30 / daysOfData;

  // 1. Model switching opportunity
  suggestions.push(...analyzeModelSwitching(events, dailyMultiplier));

  // 2. Prompt length reduction
  suggestions.push(...analyzePromptLength(events, dailyMultiplier));

  // 3. Cache utilization
  suggestions.push(...analyzeCacheUtilization(events, dailyMultiplier));

  // 4. Session management
  suggestions.push(...analyzeSessionManagement(events, dailyMultiplier));

  return suggestions.filter((s) => s.estimatedMonthlySavings > 0.5).sort((a, b) => b.estimatedMonthlySavings - a.estimatedMonthlySavings);
}

function analyzeModelSwitching(events: UsageEvent[], dailyMultiplier: number): OptimizationSuggestion[] {
  const suggestions: OptimizationSuggestion[] = [];

  // Find expensive model usage
  const modelCosts = new Map<string, { cost: number; count: number }>();
  for (const event of events) {
    const model = normalizeModelId(event.model);
    const data = modelCosts.get(model) ?? { cost: 0, count: 0 };
    data.cost += event.cost;
    data.count++;
    modelCosts.set(model, data);
  }

  // Check if Opus is heavily used — suggest Sonnet for simpler tasks
  const opusModels = ['claude-opus-4-6', 'claude-opus-4-5', 'claude-opus-4', 'claude-opus-4-1'];
  let opusCost = 0;
  let opusCount = 0;
  for (const model of opusModels) {
    const data = modelCosts.get(model);
    if (data) {
      opusCost += data.cost;
      opusCount += data.count;
    }
  }

  const totalCost = events.reduce((s, e) => s + e.cost, 0);
  if (opusCost > 0 && opusCost / totalCost > 0.5 && opusCount > 10) {
    // Assume 40% of Opus usage could be Sonnet at 1/5 the price
    const potentialSavings = opusCost * 0.4 * 0.8 * dailyMultiplier;
    suggestions.push({
      title: 'Model switching opportunity',
      description: `You're using Opus for ${Math.round((opusCost / totalCost) * 100)}% of spend. Consider using Sonnet for routine tasks — it's 5x cheaper and handles most coding tasks well.`,
      estimatedMonthlySavings: potentialSavings,
      category: 'model-switch',
    });
  }

  return suggestions;
}

function analyzePromptLength(events: UsageEvent[], dailyMultiplier: number): OptimizationSuggestion[] {
  const suggestions: OptimizationSuggestion[] = [];

  if (events.length < 5) return suggestions;

  const inputTokenCounts = events.map((e) => e.inputTokens).sort((a, b) => b - a);
  const avgInputTokens = inputTokenCounts.reduce((s, t) => s + t, 0) / inputTokenCounts.length;

  // Top 10% by input tokens
  const top10Percent = inputTokenCounts.slice(0, Math.max(1, Math.floor(events.length * 0.1)));
  const top10Avg = top10Percent.reduce((s, t) => s + t, 0) / top10Percent.length;

  if (top10Avg > avgInputTokens * 3 && avgInputTokens > 1000) {
    // Estimate: reducing top 10% by 50% saves proportional cost
    const topEvents = [...events].sort((a, b) => b.inputTokens - a.inputTokens).slice(0, Math.max(1, Math.floor(events.length * 0.1)));
    const topCost = topEvents.reduce((s, e) => s + e.cost, 0);
    const potentialSavings = topCost * 0.3 * dailyMultiplier;

    suggestions.push({
      title: 'Prompt length reduction',
      description: `Your average prompt is ${Math.round(avgInputTokens).toLocaleString()} tokens, but the top 10% average ${Math.round(top10Avg).toLocaleString()} tokens. Use @file references instead of pasting code directly.`,
      estimatedMonthlySavings: potentialSavings,
      category: 'prompt-length',
    });
  }

  return suggestions;
}

function analyzeCacheUtilization(events: UsageEvent[], dailyMultiplier: number): OptimizationSuggestion[] {
  const suggestions: OptimizationSuggestion[] = [];

  const totalInput = events.reduce((s, e) => s + e.inputTokens + (e.cacheReadTokens ?? 0), 0);
  const totalCacheRead = events.reduce((s, e) => s + (e.cacheReadTokens ?? 0), 0);

  if (totalInput === 0) return suggestions;

  const cacheHitRate = totalCacheRead / totalInput;

  if (cacheHitRate < 0.3 && events.length > 20) {
    // Low cache utilization — cache reads are 10x cheaper
    const totalCost = events.reduce((s, e) => s + e.cost, 0);
    const potentialSavings = totalCost * 0.15 * dailyMultiplier;

    suggestions.push({
      title: 'Cache utilization',
      description: `Only ${Math.round(cacheHitRate * 100)}% of your input tokens are cache reads. Prompt caching is up to 10x cheaper. Add system prompt caching for repeated instructions.`,
      estimatedMonthlySavings: potentialSavings,
      category: 'cache-utilization',
    });
  }

  return suggestions;
}

function analyzeSessionManagement(events: UsageEvent[], dailyMultiplier: number): OptimizationSuggestion[] {
  const suggestions: OptimizationSuggestion[] = [];

  // Check for burst patterns (many events in short windows)
  const sorted = [...events].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  let burstCount = 0;
  const windowMs = 30 * 60 * 1000; // 30 min windows

  for (let i = 0; i < sorted.length; i++) {
    let windowEvents = 0;
    for (let j = i; j < sorted.length && sorted[j].timestamp.getTime() - sorted[i].timestamp.getTime() < windowMs; j++) {
      windowEvents++;
    }
    if (windowEvents > 20) burstCount++;
  }

  if (burstCount > 5) {
    const totalCost = events.reduce((s, e) => s + e.cost, 0);
    const potentialSavings = totalCost * 0.1 * dailyMultiplier;

    suggestions.push({
      title: 'Session management',
      description: `You have ${burstCount} high-intensity burst periods. Spreading heavy usage across the day can help avoid rate limits and forced model downgrades.`,
      estimatedMonthlySavings: potentialSavings,
      category: 'session-management',
    });
  }

  return suggestions;
}
