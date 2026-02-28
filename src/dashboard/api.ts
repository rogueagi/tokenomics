import { Router } from 'express';
import { SQLiteStorage } from '../storage/sqlite.js';
import { generateSuggestions } from '../analysis/optimizer.js';

export function apiRoutes(): Router {
  const router = Router();
  const storage = new SQLiteStorage();

  const now = () => new Date();

  const todayStart = () => {
    const d = now();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  };

  const weekStart = () => {
    const d = now();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  };

  const monthStart = () => {
    const d = now();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  };

  router.get('/summary', (_req, res) => {
    const n = now();
    const todayEvents = storage.getEventsByDateRange(todayStart(), n);
    const weekEvents = storage.getEventsByDateRange(weekStart(), n);
    const monthEvents = storage.getEventsByDateRange(monthStart(), n);

    const summarize = (events: typeof todayEvents) => ({
      cost: events.reduce((s, e) => s + e.cost, 0),
      inputTokens: events.reduce((s, e) => s + e.inputTokens, 0),
      outputTokens: events.reduce((s, e) => s + e.outputTokens, 0),
      events: events.length,
    });

    res.json({
      today: summarize(todayEvents),
      week: summarize(weekEvents),
      month: summarize(monthEvents),
    });
  });

  router.get('/daily-spend', (req, res) => {
    const days = parseInt(req.query.days as string) || 30;
    const end = now();
    const start = new Date(end);
    start.setDate(start.getDate() - days);

    const data = storage.getDailySpend(start, end);

    // Fill in missing days with 0
    const dataMap = new Map(data.map((d) => [d.date, d.cost]));
    const filled: Array<{ date: string; cost: number }> = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      filled.push({ date: dateStr, cost: dataMap.get(dateStr) ?? 0 });
    }

    res.json(filled);
  });

  router.get('/by-tool', (_req, res) => {
    const start = new Date(now());
    start.setDate(start.getDate() - 30);
    const data = storage.getSpendByTool(start, now());
    res.json(
      data.map((d) => ({
        tool: d.tool,
        cost: d.totalCost,
        inputTokens: d.totalInputTokens,
        outputTokens: d.totalOutputTokens,
        events: d.eventCount,
      })),
    );
  });

  router.get('/by-model', (_req, res) => {
    const start = new Date(now());
    start.setDate(start.getDate() - 30);
    const data = storage.getSpendByModel(start, now());
    res.json(
      data.map((d) => ({
        model: d.model,
        cost: d.totalCost,
        inputTokens: d.totalInputTokens,
        outputTokens: d.totalOutputTokens,
        events: d.eventCount,
      })),
    );
  });

  router.get('/by-label', (_req, res) => {
    const start = new Date(now());
    start.setDate(start.getDate() - 30);
    const data = storage.getSpendByLabel(start, now());
    res.json(
      data.map((d) => ({
        label: d.label,
        cost: d.totalCost,
        events: d.eventCount,
      })),
    );
  });

  router.get('/sessions', (_req, res) => {
    const start = new Date(now());
    start.setDate(start.getDate() - 30);
    const sessions = storage.getSessions(start, now());
    res.json(
      sessions.map((s) => ({
        id: s.id,
        label: s.label,
        startedAt: s.startedAt.toISOString(),
        endedAt: s.endedAt?.toISOString() ?? null,
        durationSec: s.endedAt ? (s.endedAt.getTime() - s.startedAt.getTime()) / 1000 : null,
        cost: s.totalCost,
        inputTokens: s.totalInputTokens,
        outputTokens: s.totalOutputTokens,
      })),
    );
  });

  router.get('/rate-limits', (_req, res) => {
    const start = new Date(now());
    start.setDate(start.getDate() - 1);
    const events = storage.getRateLimitEvents(start, now());
    res.json(
      events.map((e) => ({
        tool: e.tool,
        current: e.currentUsage,
        limit: e.maxUsage,
        resetsAt: e.estimatedReset.toISOString(),
      })),
    );
  });

  router.get('/budgets', (_req, res) => {
    const budgets = storage.getBudgets();
    res.json(
      budgets.map((b) => ({
        period: b.period,
        limit: b.amount,
        spent: storage.getCurrentSpendForBudget(b),
        threshold: b.alertThreshold,
      })),
    );
  });

  router.get('/alerts', (_req, res) => {
    const start = new Date(now());
    start.setDate(start.getDate() - 30);
    const alerts = storage.getAlerts(start, now());
    res.json(
      alerts.map((a) => ({
        timestamp: a.triggeredAt.toISOString(),
        type: 'budget',
        message: `Budget alert: ${a.notifiedVia}`,
        threshold: a.budgetAmount,
        actual: a.currentSpend,
      })),
    );
  });

  router.get('/optimize', (_req, res) => {
    const start = new Date(now());
    start.setDate(start.getDate() - 30);
    const events = storage.getEventsByDateRange(start, now());
    const suggestions = generateSuggestions(events, 30);
    res.json(
      suggestions.map((s) => ({
        title: s.title,
        description: s.description,
        estimatedSavings: s.estimatedMonthlySavings,
        category: s.category,
      })),
    );
  });

  return router;
}
