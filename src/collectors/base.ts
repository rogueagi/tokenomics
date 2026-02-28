import { z } from 'zod';

export const UsageEventSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string(),
  timestamp: z.date(),
  tool: z.enum(['claude-code', 'cursor', 'copilot', 'anthropic-api', 'openai-api']),
  model: z.string(),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  cacheReadTokens: z.number().int().nonnegative().default(0),
  cacheWriteTokens: z.number().int().nonnegative().default(0),
  cost: z.number().nonnegative(),
  promptPreview: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export type UsageEvent = z.infer<typeof UsageEventSchema>;

export const RateLimitStatusSchema = z.object({
  tool: z.string(),
  limitType: z.string(),
  currentUsage: z.number(),
  maxUsage: z.number(),
  estimatedReset: z.date(),
  percentUsed: z.number(),
});

export type RateLimitStatus = z.infer<typeof RateLimitStatusSchema>;

export type ToolName = UsageEvent['tool'];

export abstract class BaseCollector {
  abstract readonly tool: ToolName;
  abstract detect(): Promise<boolean>;
  abstract collect(): AsyncGenerator<UsageEvent>;
  abstract getRateLimitStatus(): Promise<RateLimitStatus | null>;
  abstract stop(): void;
}
