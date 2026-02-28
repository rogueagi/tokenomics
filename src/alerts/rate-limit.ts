import { type RateLimitStatus } from '../collectors/base.js';
import { type AlertContext } from './index.js';

export function checkRateLimitAlerts(statuses: RateLimitStatus[]): AlertContext[] {
  const alerts: AlertContext[] = [];

  for (const status of statuses) {
    if (status.percentUsed >= 90) {
      alerts.push({
        type: 'rate-limit',
        message: `${status.tool} rate limit at ${Math.round(status.percentUsed)}% — approaching limit`,
        severity: 'critical',
      });
    } else if (status.percentUsed >= 70) {
      alerts.push({
        type: 'rate-limit',
        message: `${status.tool} rate limit at ${Math.round(status.percentUsed)}%`,
        severity: 'warning',
      });
    }
  }

  return alerts;
}
