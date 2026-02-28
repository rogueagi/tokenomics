import { type UsageEvent } from '../collectors/base.js';

export interface RateLimitPrediction {
  tool: string;
  currentVelocity: number; // events per hour
  estimatedTimeToLimit: number; // minutes
  confidence: 'low' | 'medium' | 'high';
  recommendation: string;
}

export function predictRateLimits(events: UsageEvent[], windowHours: number = 5): RateLimitPrediction[] {
  const predictions: RateLimitPrediction[] = [];

  // Group by tool
  const byTool = new Map<string, UsageEvent[]>();
  for (const event of events) {
    const existing = byTool.get(event.tool) ?? [];
    existing.push(event);
    byTool.set(event.tool, existing);
  }

  for (const [tool, toolEvents] of byTool) {
    const sorted = toolEvents.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    if (sorted.length < 3) continue;

    // Look at last N hours
    const windowMs = windowHours * 60 * 60 * 1000;
    const cutoff = Date.now() - windowMs;
    const recentEvents = sorted.filter((e) => e.timestamp.getTime() > cutoff);

    if (recentEvents.length < 2) continue;

    const timeSpanMs = recentEvents[recentEvents.length - 1].timestamp.getTime() - recentEvents[0].timestamp.getTime();
    const timeSpanHours = timeSpanMs / (60 * 60 * 1000);

    if (timeSpanHours <= 0) continue;

    const velocity = recentEvents.length / timeSpanHours;

    // Estimate limits based on tool (rough defaults)
    const estimatedLimit = getEstimatedLimit(tool);
    const remaining = Math.max(0, estimatedLimit - recentEvents.length);
    const minutesUntilLimit = velocity > 0 ? (remaining / velocity) * 60 : Infinity;

    const confidence: 'low' | 'medium' | 'high' =
      recentEvents.length > 20 ? 'high' : recentEvents.length > 5 ? 'medium' : 'low';

    let recommendation = 'Usage looks sustainable.';
    if (minutesUntilLimit < 30) {
      recommendation = 'Consider pausing or switching to a lighter model.';
    } else if (minutesUntilLimit < 120) {
      recommendation = 'Moderate usage pace. Consider spacing out requests.';
    }

    predictions.push({
      tool,
      currentVelocity: velocity,
      estimatedTimeToLimit: Math.round(minutesUntilLimit),
      confidence,
      recommendation,
    });
  }

  return predictions;
}

function getEstimatedLimit(tool: string): number {
  // Rough estimates for rate limits per window
  switch (tool) {
    case 'claude-code':
      return 100; // ~100 Opus messages per 5h window
    case 'cursor':
      return 500; // credits per period
    case 'copilot':
      return 1000; // very high limit
    case 'anthropic-api':
      return 4000; // API rate limit (tier dependent)
    case 'openai-api':
      return 10000; // API rate limit (tier dependent)
    default:
      return 500;
  }
}
