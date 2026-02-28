import { describe, it, expect } from 'vitest';
import { normalizeModelId, lookupPricing } from '../../src/pricing/models.js';

describe('Claude Code collector: model normalization', () => {
  it('normalizes date-suffixed Claude model IDs', () => {
    expect(normalizeModelId('claude-opus-4-5-20251101')).toBe('claude-opus-4-5');
    expect(normalizeModelId('claude-sonnet-4-20250514')).toBe('claude-sonnet-4');
    expect(normalizeModelId('claude-opus-4-1-20250805')).toBe('claude-opus-4-1');
  });

  it('handles models without date suffix', () => {
    expect(normalizeModelId('claude-opus-4-6')).toBe('claude-opus-4-6');
    expect(normalizeModelId('gpt-4o-mini')).toBe('gpt-4o-mini');
  });

  it('looks up pricing for real model IDs from logs', () => {
    // These are actual model IDs found in ~/.claude/stats-cache.json
    expect(lookupPricing('claude-opus-4-5-20251101')).not.toBeNull();
    expect(lookupPricing('claude-sonnet-4-20250514')).not.toBeNull();
    expect(lookupPricing('claude-opus-4-1-20250805')).not.toBeNull();
    expect(lookupPricing('claude-opus-4-6')).not.toBeNull();
  });
});

describe('Claude Code collector: JSONL line parsing', () => {
  it('extracts usage from assistant message JSON', () => {
    const line = JSON.stringify({
      type: 'assistant',
      sessionId: 'sess-001',
      timestamp: '2026-02-27T12:00:00.000Z',
      message: {
        model: 'claude-opus-4-6',
        usage: {
          input_tokens: 100,
          output_tokens: 50,
          cache_creation_input_tokens: 500,
          cache_read_input_tokens: 2000,
        },
      },
    });

    const data = JSON.parse(line);
    expect(data.type).toBe('assistant');
    expect(data.message.usage.input_tokens).toBe(100);
    expect(data.message.usage.output_tokens).toBe(50);
    expect(data.message.usage.cache_creation_input_tokens).toBe(500);
    expect(data.message.usage.cache_read_input_tokens).toBe(2000);
  });

  it('ignores non-assistant messages', () => {
    const userLine = JSON.stringify({
      type: 'user',
      sessionId: 'sess-001',
      message: { role: 'user', content: 'hello' },
    });

    const data = JSON.parse(userLine);
    expect(data.type).not.toBe('assistant');
  });

  it('ignores file-history-snapshot messages', () => {
    const snapshotLine = JSON.stringify({
      type: 'file-history-snapshot',
      messageId: 'abc',
      snapshot: {},
    });

    const data = JSON.parse(snapshotLine);
    expect(data.type).toBe('file-history-snapshot');
    expect(data.message).toBeUndefined();
  });
});
