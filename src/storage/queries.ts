export interface QueryResult {
  sql: string;
  params: unknown[];
}

export function queryEventsByDateRange(start: Date, end: Date): QueryResult {
  return {
    sql: `
      SELECT * FROM usage_events
      WHERE timestamp >= ? AND timestamp <= ?
      ORDER BY timestamp ASC
    `,
    params: [start.toISOString(), end.toISOString()],
  };
}

export function queryEventsBySession(sessionId: string): QueryResult {
  return {
    sql: `
      SELECT * FROM usage_events
      WHERE session_id = ?
      ORDER BY timestamp ASC
    `,
    params: [sessionId],
  };
}

export function querySpendByTool(start: Date, end: Date): QueryResult {
  return {
    sql: `
      SELECT
        tool,
        SUM(cost) as total_cost,
        SUM(input_tokens) as total_input_tokens,
        SUM(output_tokens) as total_output_tokens,
        COUNT(*) as event_count
      FROM usage_events
      WHERE timestamp >= ? AND timestamp <= ?
      GROUP BY tool
      ORDER BY total_cost DESC
    `,
    params: [start.toISOString(), end.toISOString()],
  };
}

export function querySpendByModel(start: Date, end: Date): QueryResult {
  return {
    sql: `
      SELECT
        model,
        SUM(cost) as total_cost,
        SUM(input_tokens) as total_input_tokens,
        SUM(output_tokens) as total_output_tokens,
        COUNT(*) as event_count
      FROM usage_events
      WHERE timestamp >= ? AND timestamp <= ?
      GROUP BY model
      ORDER BY total_cost DESC
    `,
    params: [start.toISOString(), end.toISOString()],
  };
}

export function querySpendByLabel(start: Date, end: Date): QueryResult {
  return {
    sql: `
      SELECT
        s.label,
        SUM(e.cost) as total_cost,
        COUNT(*) as event_count
      FROM usage_events e
      JOIN sessions s ON e.session_id = s.id
      WHERE e.timestamp >= ? AND e.timestamp <= ?
        AND s.label IS NOT NULL
      GROUP BY s.label
      ORDER BY total_cost DESC
    `,
    params: [start.toISOString(), end.toISOString()],
  };
}

export function queryTotalSpend(start: Date, end: Date): QueryResult {
  return {
    sql: `
      SELECT COALESCE(SUM(cost), 0) as total
      FROM usage_events
      WHERE timestamp >= ? AND timestamp <= ?
    `,
    params: [start.toISOString(), end.toISOString()],
  };
}

export function queryDailySpend(start: Date, end: Date): QueryResult {
  return {
    sql: `
      SELECT
        DATE(timestamp) as date,
        SUM(cost) as cost
      FROM usage_events
      WHERE timestamp >= ? AND timestamp <= ?
      GROUP BY DATE(timestamp)
      ORDER BY date ASC
    `,
    params: [start.toISOString(), end.toISOString()],
  };
}

export function querySessions(start: Date, end: Date): QueryResult {
  return {
    sql: `
      SELECT * FROM sessions
      WHERE started_at >= ? AND started_at <= ?
      ORDER BY started_at DESC
    `,
    params: [start.toISOString(), end.toISOString()],
  };
}

export function queryBudgets(): QueryResult {
  return {
    sql: `SELECT * FROM budgets ORDER BY created_at DESC`,
    params: [],
  };
}

export function queryAlerts(start: Date, end: Date): QueryResult {
  return {
    sql: `
      SELECT * FROM alerts
      WHERE triggered_at >= ? AND triggered_at <= ?
      ORDER BY triggered_at DESC
    `,
    params: [start.toISOString(), end.toISOString()],
  };
}

export function queryRateLimitEvents(start: Date, end: Date): QueryResult {
  return {
    sql: `
      SELECT * FROM rate_limit_events
      WHERE timestamp >= ? AND timestamp <= ?
      ORDER BY timestamp DESC
    `,
    params: [start.toISOString(), end.toISOString()],
  };
}

export function querySpendForPeriod(periodStart: Date, periodEnd: Date): QueryResult {
  return {
    sql: `
      SELECT COALESCE(SUM(cost), 0) as total
      FROM usage_events
      WHERE timestamp >= ? AND timestamp < ?
    `,
    params: [periodStart.toISOString(), periodEnd.toISOString()],
  };
}
