import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { SQLiteStorage } from '../../src/storage/sqlite.js';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { v4 as uuidv4 } from 'uuid';

describe('report: data queries', () => {
  let storage: SQLiteStorage;
  let dbPath: string;

  beforeEach(() => {
    const dir = path.join(os.tmpdir(), 'tokenomics-report-test-' + uuidv4());
    fs.mkdirSync(dir, { recursive: true });
    dbPath = path.join(dir, 'test.sqlite');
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

  it('groups spend by model', () => {
    const session = storage.createSession('test');
    storage.insertEvents([
      { id: uuidv4(), sessionId: session.id, timestamp: new Date(), tool: 'claude-code', model: 'claude-opus-4-6', inputTokens: 100, outputTokens: 50, cacheReadTokens: 0, cacheWriteTokens: 0, cost: 3.0 },
      { id: uuidv4(), sessionId: session.id, timestamp: new Date(), tool: 'claude-code', model: 'claude-sonnet-4-5', inputTokens: 200, outputTokens: 100, cacheReadTokens: 0, cacheWriteTokens: 0, cost: 1.0 },
      { id: uuidv4(), sessionId: session.id, timestamp: new Date(), tool: 'claude-code', model: 'claude-opus-4-6', inputTokens: 100, outputTokens: 50, cacheReadTokens: 0, cacheWriteTokens: 0, cost: 2.0 },
    ]);

    const start = new Date(Date.now() - 60000);
    const end = new Date(Date.now() + 60000);
    const byModel = storage.getSpendByModel(start, end);

    expect(byModel).toHaveLength(2);
    // Sorted by cost desc
    expect(byModel[0].model).toBe('claude-opus-4-6');
    expect(byModel[0].totalCost).toBeCloseTo(5.0);
    expect(byModel[0].eventCount).toBe(2);
    expect(byModel[1].model).toBe('claude-sonnet-4-5');
    expect(byModel[1].totalCost).toBeCloseTo(1.0);
  });

  it('groups spend by label', () => {
    const s1 = storage.createSession('feature-a');
    const s2 = storage.createSession('feature-b');

    storage.insertEvent({
      id: uuidv4(), sessionId: s1.id, timestamp: new Date(),
      tool: 'claude-code', model: 'm', inputTokens: 0, outputTokens: 0,
      cacheReadTokens: 0, cacheWriteTokens: 0, cost: 5.0,
    });
    storage.insertEvent({
      id: uuidv4(), sessionId: s2.id, timestamp: new Date(),
      tool: 'claude-code', model: 'm', inputTokens: 0, outputTokens: 0,
      cacheReadTokens: 0, cacheWriteTokens: 0, cost: 2.0,
    });

    const start = new Date(Date.now() - 60000);
    const end = new Date(Date.now() + 60000);
    const byLabel = storage.getSpendByLabel(start, end);

    expect(byLabel).toHaveLength(2);
    expect(byLabel[0].label).toBe('feature-a');
    expect(byLabel[0].totalCost).toBeCloseTo(5.0);
  });

  it('computes daily spend', () => {
    const session = storage.createSession('test');
    storage.insertEvent({
      id: uuidv4(), sessionId: session.id, timestamp: new Date(),
      tool: 'claude-code', model: 'm', inputTokens: 0, outputTokens: 0,
      cacheReadTokens: 0, cacheWriteTokens: 0, cost: 7.5,
    });

    const start = new Date(Date.now() - 60000);
    const end = new Date(Date.now() + 60000);
    const daily = storage.getDailySpend(start, end);

    expect(daily.length).toBeGreaterThanOrEqual(1);
    expect(daily[0].cost).toBeCloseTo(7.5);
  });
});
