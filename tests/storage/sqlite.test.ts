import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SQLiteStorage } from '../../src/storage/sqlite.js';
import { type UsageEvent } from '../../src/collectors/base.js';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { v4 as uuidv4 } from 'uuid';

function tmpDb(): string {
  const dir = path.join(os.tmpdir(), 'tokenomics-test-' + uuidv4());
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'test.sqlite');
}

describe('SQLiteStorage', () => {
  let storage: SQLiteStorage;
  let dbPath: string;

  beforeEach(() => {
    dbPath = tmpDb();
    storage = new SQLiteStorage(dbPath);
  });

  afterEach(() => {
    storage.close();
    try {
      fs.unlinkSync(dbPath);
      fs.rmdirSync(path.dirname(dbPath));
    } catch {
      // cleanup best effort
    }
  });

  describe('sessions', () => {
    it('creates and retrieves a session', () => {
      const session = storage.createSession('test-label');
      expect(session.id).toBeDefined();
      expect(session.label).toBe('test-label');
      expect(session.totalCost).toBe(0);

      const retrieved = storage.getSession(session.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved!.label).toBe('test-label');
    });

    it('ends a session', () => {
      const session = storage.createSession();
      expect(session.endedAt).toBeNull();

      storage.endSession(session.id);
      const ended = storage.getSession(session.id);
      expect(ended!.endedAt).not.toBeNull();
    });

    it('lists sessions by date range', () => {
      storage.createSession('s1');
      storage.createSession('s2');

      const start = new Date(Date.now() - 60000);
      const end = new Date(Date.now() + 60000);
      const sessions = storage.getSessions(start, end);
      expect(sessions.length).toBe(2);
    });
  });

  describe('events', () => {
    it('inserts and retrieves events', () => {
      const session = storage.createSession('test');
      const event: UsageEvent = {
        id: uuidv4(),
        sessionId: session.id,
        timestamp: new Date(),
        tool: 'claude-code',
        model: 'claude-opus-4-6',
        inputTokens: 100,
        outputTokens: 50,
        cacheReadTokens: 2000,
        cacheWriteTokens: 500,
        cost: 0.05,
      };

      storage.insertEvent(event);
      const events = storage.getSessionEvents(session.id);
      expect(events).toHaveLength(1);
      expect(events[0].tool).toBe('claude-code');
      expect(events[0].inputTokens).toBe(100);
    });

    it('updates session totals on event insert', () => {
      const session = storage.createSession('test');
      storage.insertEvent({
        id: uuidv4(),
        sessionId: session.id,
        timestamp: new Date(),
        tool: 'claude-code',
        model: 'claude-opus-4-6',
        inputTokens: 100,
        outputTokens: 50,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        cost: 1.5,
      });

      const updated = storage.getSession(session.id);
      expect(updated!.totalCost).toBeCloseTo(1.5);
      expect(updated!.totalInputTokens).toBe(100);
    });

    it('batch inserts events in transaction', () => {
      const session = storage.createSession('batch');
      const events: UsageEvent[] = Array.from({ length: 5 }, (_, i) => ({
        id: uuidv4(),
        sessionId: session.id,
        timestamp: new Date(),
        tool: 'claude-code' as const,
        model: 'claude-opus-4-6',
        inputTokens: 100 * (i + 1),
        outputTokens: 50 * (i + 1),
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        cost: 0.1 * (i + 1),
      }));

      storage.insertEvents(events);
      const retrieved = storage.getSessionEvents(session.id);
      expect(retrieved).toHaveLength(5);
    });
  });

  describe('aggregations', () => {
    it('calculates spend by tool', () => {
      const session = storage.createSession('test');
      storage.insertEvent({
        id: uuidv4(),
        sessionId: session.id,
        timestamp: new Date(),
        tool: 'claude-code',
        model: 'claude-opus-4-6',
        inputTokens: 100,
        outputTokens: 50,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        cost: 2.0,
      });

      const start = new Date(Date.now() - 60000);
      const end = new Date(Date.now() + 60000);
      const byTool = storage.getSpendByTool(start, end);
      expect(byTool).toHaveLength(1);
      expect(byTool[0].tool).toBe('claude-code');
      expect(byTool[0].totalCost).toBeCloseTo(2.0);
    });

    it('calculates total spend', () => {
      const session = storage.createSession('test');
      storage.insertEvents([
        { id: uuidv4(), sessionId: session.id, timestamp: new Date(), tool: 'claude-code', model: 'm', inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, cost: 1.5 },
        { id: uuidv4(), sessionId: session.id, timestamp: new Date(), tool: 'claude-code', model: 'm', inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, cost: 2.5 },
      ]);

      const start = new Date(Date.now() - 60000);
      const end = new Date(Date.now() + 60000);
      const total = storage.getTotalSpend(start, end);
      expect(total).toBeCloseTo(4.0);
    });
  });

  describe('budgets', () => {
    it('sets and retrieves budgets', () => {
      storage.setBudget('daily', 20);
      const budgets = storage.getBudgets();
      expect(budgets).toHaveLength(1);
      expect(budgets[0].period).toBe('daily');
      expect(budgets[0].amount).toBe(20);
    });

    it('upserts budget for same period', () => {
      storage.setBudget('daily', 20);
      storage.setBudget('daily', 50);
      const budgets = storage.getBudgets();
      const daily = budgets.filter((b) => b.period === 'daily');
      expect(daily).toHaveLength(1);
      expect(daily[0].amount).toBe(50);
    });
  });
});
