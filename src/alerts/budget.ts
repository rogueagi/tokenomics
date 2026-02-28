import { type StorageClient, type Budget } from '../storage/index.js';
import { type AlertContext } from './index.js';

export function checkBudgetThresholds(budgets: Budget[], storage: StorageClient): AlertContext[] {
  const alerts: AlertContext[] = [];

  for (const budget of budgets) {
    const currentSpend = storage.getCurrentSpendForBudget(budget);
    const ratio = currentSpend / budget.amount;

    if (ratio >= 1.0) {
      alerts.push({
        type: 'budget',
        message: `${budget.period} budget exceeded: $${currentSpend.toFixed(2)} / $${budget.amount.toFixed(2)}`,
        severity: 'critical',
        budget,
        currentSpend,
      });
    } else if (ratio >= budget.alertThreshold) {
      alerts.push({
        type: 'budget',
        message: `${budget.period} budget at ${Math.round(ratio * 100)}%: $${currentSpend.toFixed(2)} / $${budget.amount.toFixed(2)}`,
        severity: 'warning',
        budget,
        currentSpend,
      });
    }
  }

  return alerts;
}
