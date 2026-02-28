import { type RateLimitStatus } from '../collectors/base.js';

interface UsageSnapshot {
  timestamp: number;
  usage: number;
}

export class RateLimitTracker {
  private history: Map<string, UsageSnapshot[]> = new Map();
  private currentStatus: Map<string, RateLimitStatus> = new Map();

  update(tool: string, currentUsage: number, maxUsage: number, limitType: string): void {
    const now = Date.now();
    const key = `${tool}:${limitType}`;

    if (!this.history.has(key)) {
      this.history.set(key, []);
    }

    const snapshots = this.history.get(key)!;
    snapshots.push({ timestamp: now, usage: currentUsage });

    // Keep last 100 snapshots
    if (snapshots.length > 100) {
      snapshots.splice(0, snapshots.length - 100);
    }

    const percentUsed = maxUsage > 0 ? (currentUsage / maxUsage) * 100 : 0;
    const estimatedReset = this.estimateReset(key, currentUsage, maxUsage);

    this.currentStatus.set(key, {
      tool,
      limitType,
      currentUsage,
      maxUsage,
      percentUsed,
      estimatedReset,
    });
  }

  getStatus(tool: string): RateLimitStatus | null {
    for (const [key, status] of this.currentStatus) {
      if (key.startsWith(`${tool}:`)) {
        return status;
      }
    }
    return null;
  }

  getAllStatuses(): RateLimitStatus[] {
    return [...this.currentStatus.values()];
  }

  predict(tool: string): { minutesUntilLimit: number; velocity: number } | null {
    for (const [key, snapshots] of this.history) {
      if (!key.startsWith(`${tool}:`)) continue;

      const status = this.currentStatus.get(key);
      if (!status || snapshots.length < 2) return null;

      const recent = snapshots.slice(-10);
      const first = recent[0];
      const last = recent[recent.length - 1];
      const timeDiffMin = (last.timestamp - first.timestamp) / 60_000;
      const usageDiff = last.usage - first.usage;

      if (timeDiffMin <= 0 || usageDiff <= 0) return null;

      const velocity = usageDiff / timeDiffMin; // usage per minute
      const remaining = status.maxUsage - status.currentUsage;
      const minutesUntilLimit = remaining / velocity;

      return { minutesUntilLimit, velocity };
    }
    return null;
  }

  private estimateReset(key: string, currentUsage: number, maxUsage: number): Date {
    const snapshots = this.history.get(key) ?? [];
    if (snapshots.length < 2) {
      // Default: 5 hours from now (Claude Code style)
      return new Date(Date.now() + 5 * 60 * 60 * 1000);
    }

    const recent = snapshots.slice(-10);
    const first = recent[0];
    const last = recent[recent.length - 1];
    const timeDiffMs = last.timestamp - first.timestamp;
    const usageDiff = last.usage - first.usage;

    if (usageDiff <= 0 || timeDiffMs <= 0) {
      return new Date(Date.now() + 5 * 60 * 60 * 1000);
    }

    const msPerUnit = timeDiffMs / usageDiff;
    const remaining = maxUsage - currentUsage;
    return new Date(Date.now() + remaining * msPerUnit);
  }
}
