export function formatCurrency(amount: number): string {
  return '$' + amount.toFixed(2);
}

export function formatTokens(count: number): string {
  if (count >= 1_000_000) return (count / 1_000_000).toFixed(1) + 'M tokens';
  if (count >= 1_000) return (count / 1_000).toFixed(1) + 'K tokens';
  return count + ' tokens';
}

export function formatDuration(ms: number): string {
  if (ms <= 0) return '0s';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function formatPercent(ratio: number): string {
  return Math.round(ratio * 100) + '%';
}

export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}
