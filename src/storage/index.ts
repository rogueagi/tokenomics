import { UsageEvent } from '../collectors/base.js';

export interface ToolSpend {
  tool: string;
  totalCost: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  eventCount: number;
}

export interface ModelSpend {
  model: string;
  totalCost: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  eventCount: number;
}

export interface LabelSpend {
  label: string;
  totalCost: number;
  eventCount: number;
}

export interface Session {
  id: string;
  label: string | null;
  startedAt: Date;
  endedAt: Date | null;
  totalCost: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  notes: string | null;
}

export interface Budget {
  id: string;
  period: 'daily' | 'weekly' | 'monthly';
  amount: number;
  alertThreshold: number;
  createdAt: Date;
}

export interface Alert {
  id: string;
  budgetId: string;
  triggeredAt: Date;
  currentSpend: number;
  budgetAmount: number;
  notifiedVia: string;
}

export interface StorageClient {
  // Sessions
  createSession(label?: string): Session;
  endSession(sessionId: string): void;
  getSession(sessionId: string): Session | null;
  getSessions(start: Date, end: Date): Session[];

  // Events
  insertEvent(event: UsageEvent): void;
  insertEvents(events: UsageEvent[]): void;
  getSessionEvents(sessionId: string): UsageEvent[];
  getEventsByDateRange(start: Date, end: Date): UsageEvent[];

  // Aggregations
  getSpendByTool(start: Date, end: Date): ToolSpend[];
  getSpendByModel(start: Date, end: Date): ModelSpend[];
  getSpendByLabel(start: Date, end: Date): LabelSpend[];
  getTotalSpend(start: Date, end: Date): number;
  getDailySpend(start: Date, end: Date): Array<{ date: string; cost: number }>;

  // Budgets
  setBudget(period: 'daily' | 'weekly' | 'monthly', amount: number, threshold?: number): Budget;
  getBudgets(): Budget[];
  getCurrentSpendForBudget(budget: Budget): number;

  // Alerts
  insertAlert(alert: Omit<Alert, 'id'>): Alert;
  getAlerts(start: Date, end: Date): Alert[];

  // Rate Limits
  insertRateLimitEvent(event: {
    tool: string;
    limitType: string;
    currentUsage: number;
    maxUsage: number;
    estimatedReset: Date;
  }): void;
  getRateLimitEvents(start: Date, end: Date): Array<{
    id: string;
    timestamp: Date;
    tool: string;
    limitType: string;
    currentUsage: number;
    maxUsage: number;
    estimatedReset: Date;
  }>;

  // Lifecycle
  close(): void;
}
