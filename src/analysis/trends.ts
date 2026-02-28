export interface DailyTrend {
  date: string;
  cost: number;
  inputTokens: number;
  outputTokens: number;
  events: number;
}

export interface TrendSummary {
  daily: DailyTrend[];
  averageDailyCost: number;
  projectedMonthlyCost: number;
  trendDirection: 'up' | 'down' | 'stable';
  changePercent: number;
}

export function analyzeTrends(dailyData: DailyTrend[]): TrendSummary {
  if (dailyData.length === 0) {
    return {
      daily: [],
      averageDailyCost: 0,
      projectedMonthlyCost: 0,
      trendDirection: 'stable',
      changePercent: 0,
    };
  }

  const totalCost = dailyData.reduce((sum, d) => sum + d.cost, 0);
  const averageDailyCost = totalCost / dailyData.length;
  const projectedMonthlyCost = averageDailyCost * 30;

  // Compare first half vs second half for trend direction
  const mid = Math.floor(dailyData.length / 2);
  const firstHalf = dailyData.slice(0, mid);
  const secondHalf = dailyData.slice(mid);

  const firstAvg = firstHalf.length > 0 ? firstHalf.reduce((s, d) => s + d.cost, 0) / firstHalf.length : 0;
  const secondAvg = secondHalf.length > 0 ? secondHalf.reduce((s, d) => s + d.cost, 0) / secondHalf.length : 0;

  let trendDirection: 'up' | 'down' | 'stable' = 'stable';
  let changePercent = 0;

  if (firstAvg > 0) {
    changePercent = ((secondAvg - firstAvg) / firstAvg) * 100;
    if (changePercent > 10) trendDirection = 'up';
    else if (changePercent < -10) trendDirection = 'down';
  }

  return {
    daily: dailyData,
    averageDailyCost,
    projectedMonthlyCost,
    trendDirection,
    changePercent,
  };
}
