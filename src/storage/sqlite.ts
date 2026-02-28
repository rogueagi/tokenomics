import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import fs from 'node:fs';
import path from 'node:path';
import { type UsageEvent } from '../collectors/base.js';
import {
  type StorageClient,
  type Session,
  type Budget,
  type Alert,
  type ToolSpend,
  type ModelSpend,
  type LabelSpend,
} from './index.js';
import { getDbPath } from '../utils/config.js';

const MIGRATION_001 = `
CREATE TABLE IF NOT EXISTS migrations (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  label TEXT,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  total_cost REAL DEFAULT 0,
  total_input_tokens INTEGER DEFAULT 0,
  total_output_tokens INTEGER DEFAULT 0,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS usage_events (
  id TEXT PRIMARY KEY,
  session_id TEXT REFERENCES sessions(id),
  timestamp TEXT NOT NULL,
  tool TEXT NOT NULL,
  model TEXT NOT NULL,
  input_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  cache_read_tokens INTEGER DEFAULT 0,
  cache_write_tokens INTEGER DEFAULT 0,
  cost REAL DEFAULT 0,
  prompt_preview TEXT,
  metadata TEXT
);

CREATE TABLE IF NOT EXISTS rate_limit_events (
  id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL,
  tool TEXT NOT NULL,
  limit_type TEXT,
  current_usage REAL,
  max_usage REAL,
  estimated_reset TEXT
);

CREATE INDEX IF NOT EXISTS idx_usage_events_session ON usage_events(session_id);
CREATE INDEX IF NOT EXISTS idx_usage_events_timestamp ON usage_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_usage_events_tool ON usage_events(tool);
CREATE INDEX IF NOT EXISTS idx_rate_limit_events_timestamp ON rate_limit_events(timestamp);
`;

const MIGRATION_002 = `
CREATE TABLE IF NOT EXISTS budgets (
  id TEXT PRIMARY KEY,
  period TEXT NOT NULL,
  amount REAL NOT NULL,
  alert_threshold REAL DEFAULT 0.8,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  budget_id TEXT REFERENCES budgets(id),
  triggered_at TEXT NOT NULL,
  current_spend REAL,
  budget_amount REAL,
  notified_via TEXT
);
`;

const MIGRATIONS = [
  { name: '001-initial', sql: MIGRATION_001 },
  { name: '002-budgets', sql: MIGRATION_002 },
];

export class SQLiteStorage implements StorageClient {
  private db: Database.Database;

  constructor(dbPath?: string) {
    const resolvedPath = dbPath ?? getDbPath();
    const dir = path.dirname(resolvedPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(resolvedPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.runMigrations();
  }

  private runMigrations(): void {
    // Ensure migrations table exists first
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );
    `);

    const applied = new Set(
      this.db
        .prepare('SELECT name FROM migrations')
        .all()
        .map((r) => (r as { name: string }).name),
    );

    for (const migration of MIGRATIONS) {
      if (!applied.has(migration.name)) {
        this.db.exec(migration.sql);
        this.db
          .prepare('INSERT INTO migrations (name, applied_at) VALUES (?, ?)')
          .run(migration.name, new Date().toISOString());
      }
    }
  }

  // Sessions
  createSession(label?: string): Session {
    const id = uuidv4();
    const now = new Date();
    this.db
      .prepare(
        'INSERT INTO sessions (id, label, started_at, total_cost, total_input_tokens, total_output_tokens) VALUES (?, ?, ?, 0, 0, 0)',
      )
      .run(id, label ?? null, now.toISOString());
    return {
      id,
      label: label ?? null,
      startedAt: now,
      endedAt: null,
      totalCost: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      notes: null,
    };
  }

  endSession(sessionId: string): void {
    this.db
      .prepare('UPDATE sessions SET ended_at = ? WHERE id = ?')
      .run(new Date().toISOString(), sessionId);
  }

  getSession(sessionId: string): Session | null {
    const row = this.db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId) as
      | Record<string, unknown>
      | undefined;
    return row ? this.mapSession(row) : null;
  }

  getSessions(start: Date, end: Date): Session[] {
    const rows = this.db
      .prepare('SELECT * FROM sessions WHERE started_at >= ? AND started_at <= ? ORDER BY started_at DESC')
      .all(start.toISOString(), end.toISOString()) as Record<string, unknown>[];
    return rows.map((r) => this.mapSession(r));
  }

  // Events
  insertEvent(event: UsageEvent): void {
    this.db
      .prepare(
        `INSERT INTO usage_events (id, session_id, timestamp, tool, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, cost, prompt_preview, metadata)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        event.id,
        event.sessionId,
        event.timestamp.toISOString(),
        event.tool,
        event.model,
        event.inputTokens,
        event.outputTokens,
        event.cacheReadTokens ?? 0,
        event.cacheWriteTokens ?? 0,
        event.cost,
        event.promptPreview ?? null,
        event.metadata ? JSON.stringify(event.metadata) : null,
      );

    // Update session totals
    this.db
      .prepare(
        `UPDATE sessions SET
           total_cost = total_cost + ?,
           total_input_tokens = total_input_tokens + ?,
           total_output_tokens = total_output_tokens + ?
         WHERE id = ?`,
      )
      .run(event.cost, event.inputTokens, event.outputTokens, event.sessionId);
  }

  insertEvents(events: UsageEvent[]): void {
    const tx = this.db.transaction(() => {
      for (const event of events) {
        this.insertEvent(event);
      }
    });
    tx();
  }

  getSessionEvents(sessionId: string): UsageEvent[] {
    const rows = this.db
      .prepare('SELECT * FROM usage_events WHERE session_id = ? ORDER BY timestamp ASC')
      .all(sessionId) as Record<string, unknown>[];
    return rows.map((r) => this.mapEvent(r));
  }

  getEventsByDateRange(start: Date, end: Date): UsageEvent[] {
    const rows = this.db
      .prepare('SELECT * FROM usage_events WHERE timestamp >= ? AND timestamp <= ? ORDER BY timestamp ASC')
      .all(start.toISOString(), end.toISOString()) as Record<string, unknown>[];
    return rows.map((r) => this.mapEvent(r));
  }

  // Aggregations
  getSpendByTool(start: Date, end: Date): ToolSpend[] {
    return this.db
      .prepare(
        `SELECT tool, SUM(cost) as total_cost, SUM(input_tokens) as total_input_tokens,
                SUM(output_tokens) as total_output_tokens, COUNT(*) as event_count
         FROM usage_events WHERE timestamp >= ? AND timestamp <= ?
         GROUP BY tool ORDER BY total_cost DESC`,
      )
      .all(start.toISOString(), end.toISOString())
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return {
          tool: row.tool as string,
          totalCost: row.total_cost as number,
          totalInputTokens: row.total_input_tokens as number,
          totalOutputTokens: row.total_output_tokens as number,
          eventCount: row.event_count as number,
        };
      });
  }

  getSpendByModel(start: Date, end: Date): ModelSpend[] {
    return this.db
      .prepare(
        `SELECT model, SUM(cost) as total_cost, SUM(input_tokens) as total_input_tokens,
                SUM(output_tokens) as total_output_tokens, COUNT(*) as event_count
         FROM usage_events WHERE timestamp >= ? AND timestamp <= ?
         GROUP BY model ORDER BY total_cost DESC`,
      )
      .all(start.toISOString(), end.toISOString())
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return {
          model: row.model as string,
          totalCost: row.total_cost as number,
          totalInputTokens: row.total_input_tokens as number,
          totalOutputTokens: row.total_output_tokens as number,
          eventCount: row.event_count as number,
        };
      });
  }

  getSpendByLabel(start: Date, end: Date): LabelSpend[] {
    return this.db
      .prepare(
        `SELECT s.label, SUM(e.cost) as total_cost, COUNT(*) as event_count
         FROM usage_events e JOIN sessions s ON e.session_id = s.id
         WHERE e.timestamp >= ? AND e.timestamp <= ? AND s.label IS NOT NULL
         GROUP BY s.label ORDER BY total_cost DESC`,
      )
      .all(start.toISOString(), end.toISOString())
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return {
          label: row.label as string,
          totalCost: row.total_cost as number,
          eventCount: row.event_count as number,
        };
      });
  }

  getTotalSpend(start: Date, end: Date): number {
    const row = this.db
      .prepare(
        'SELECT COALESCE(SUM(cost), 0) as total FROM usage_events WHERE timestamp >= ? AND timestamp <= ?',
      )
      .get(start.toISOString(), end.toISOString()) as { total: number };
    return row.total;
  }

  getDailySpend(start: Date, end: Date): Array<{ date: string; cost: number }> {
    return this.db
      .prepare(
        `SELECT DATE(timestamp) as date, SUM(cost) as cost
         FROM usage_events WHERE timestamp >= ? AND timestamp <= ?
         GROUP BY DATE(timestamp) ORDER BY date ASC`,
      )
      .all(start.toISOString(), end.toISOString())
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return { date: row.date as string, cost: row.cost as number };
      });
  }

  // Budgets
  setBudget(period: 'daily' | 'weekly' | 'monthly', amount: number, threshold = 0.8): Budget {
    // Upsert: delete existing budget for this period
    this.db.prepare('DELETE FROM budgets WHERE period = ?').run(period);
    const id = uuidv4();
    const now = new Date();
    this.db
      .prepare('INSERT INTO budgets (id, period, amount, alert_threshold, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(id, period, amount, threshold, now.toISOString());
    return { id, period, amount, alertThreshold: threshold, createdAt: now };
  }

  getBudgets(): Budget[] {
    return this.db
      .prepare('SELECT * FROM budgets ORDER BY created_at DESC')
      .all()
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return {
          id: row.id as string,
          period: row.period as 'daily' | 'weekly' | 'monthly',
          amount: row.amount as number,
          alertThreshold: row.alert_threshold as number,
          createdAt: new Date(row.created_at as string),
        };
      });
  }

  getCurrentSpendForBudget(budget: Budget): number {
    const now = new Date();
    let start: Date;

    switch (budget.period) {
      case 'daily':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'weekly': {
        const day = now.getDay();
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
        break;
      }
      case 'monthly':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
    }

    return this.getTotalSpend(start, now);
  }

  // Alerts
  insertAlert(alert: Omit<Alert, 'id'>): Alert {
    const id = uuidv4();
    this.db
      .prepare(
        'INSERT INTO alerts (id, budget_id, triggered_at, current_spend, budget_amount, notified_via) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(id, alert.budgetId, alert.triggeredAt.toISOString(), alert.currentSpend, alert.budgetAmount, alert.notifiedVia);
    return { id, ...alert };
  }

  getAlerts(start: Date, end: Date): Alert[] {
    return this.db
      .prepare('SELECT * FROM alerts WHERE triggered_at >= ? AND triggered_at <= ? ORDER BY triggered_at DESC')
      .all(start.toISOString(), end.toISOString())
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return {
          id: row.id as string,
          budgetId: row.budget_id as string,
          triggeredAt: new Date(row.triggered_at as string),
          currentSpend: row.current_spend as number,
          budgetAmount: row.budget_amount as number,
          notifiedVia: row.notified_via as string,
        };
      });
  }

  // Rate Limits
  insertRateLimitEvent(event: {
    tool: string;
    limitType: string;
    currentUsage: number;
    maxUsage: number;
    estimatedReset: Date;
  }): void {
    this.db
      .prepare(
        'INSERT INTO rate_limit_events (id, timestamp, tool, limit_type, current_usage, max_usage, estimated_reset) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        uuidv4(),
        new Date().toISOString(),
        event.tool,
        event.limitType,
        event.currentUsage,
        event.maxUsage,
        event.estimatedReset.toISOString(),
      );
  }

  getRateLimitEvents(
    start: Date,
    end: Date,
  ): Array<{
    id: string;
    timestamp: Date;
    tool: string;
    limitType: string;
    currentUsage: number;
    maxUsage: number;
    estimatedReset: Date;
  }> {
    return this.db
      .prepare(
        'SELECT * FROM rate_limit_events WHERE timestamp >= ? AND timestamp <= ? ORDER BY timestamp DESC',
      )
      .all(start.toISOString(), end.toISOString())
      .map((r: unknown) => {
        const row = r as Record<string, unknown>;
        return {
          id: row.id as string,
          timestamp: new Date(row.timestamp as string),
          tool: row.tool as string,
          limitType: row.limit_type as string,
          currentUsage: row.current_usage as number,
          maxUsage: row.max_usage as number,
          estimatedReset: new Date(row.estimated_reset as string),
        };
      });
  }

  close(): void {
    this.db.close();
  }

  // Helpers
  private mapSession(row: Record<string, unknown>): Session {
    return {
      id: row.id as string,
      label: (row.label as string) ?? null,
      startedAt: new Date(row.started_at as string),
      endedAt: row.ended_at ? new Date(row.ended_at as string) : null,
      totalCost: (row.total_cost as number) ?? 0,
      totalInputTokens: (row.total_input_tokens as number) ?? 0,
      totalOutputTokens: (row.total_output_tokens as number) ?? 0,
      notes: (row.notes as string) ?? null,
    };
  }

  private mapEvent(row: Record<string, unknown>): UsageEvent {
    return {
      id: row.id as string,
      sessionId: row.session_id as string,
      timestamp: new Date(row.timestamp as string),
      tool: row.tool as UsageEvent['tool'],
      model: row.model as string,
      inputTokens: (row.input_tokens as number) ?? 0,
      outputTokens: (row.output_tokens as number) ?? 0,
      cacheReadTokens: (row.cache_read_tokens as number) ?? 0,
      cacheWriteTokens: (row.cache_write_tokens as number) ?? 0,
      cost: (row.cost as number) ?? 0,
      promptPreview: (row.prompt_preview as string) ?? undefined,
      metadata: row.metadata ? (JSON.parse(row.metadata as string) as Record<string, unknown>) : undefined,
    };
  }
}
