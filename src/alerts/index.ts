import { type UsageEvent } from '../collectors/base.js';
import { type StorageClient, type Budget } from '../storage/index.js';
import { checkBudgetThresholds } from './budget.js';
import { terminalNotify } from './notifiers/terminal.js';
import { systemNotify } from './notifiers/system.js';
import { slackNotify } from './notifiers/slack.js';
import { loadConfig } from '../utils/config.js';

export interface AlertContext {
  type: 'budget' | 'rate-limit';
  message: string;
  severity: 'warning' | 'critical';
  budget?: Budget;
  currentSpend?: number;
}

export class AlertEngine {
  private storage: StorageClient;
  private lastAlerted: Map<string, number> = new Map();
  private cooldownMs = 5 * 60 * 1000; // 5 min cooldown between same alert

  constructor(storage: StorageClient) {
    this.storage = storage;
  }

  async check(_event: UsageEvent): Promise<void> {
    const budgets = this.storage.getBudgets();
    const alerts = checkBudgetThresholds(budgets, this.storage);

    for (const alert of alerts) {
      const key = `${alert.type}:${alert.budget?.period ?? 'unknown'}`;
      const lastTime = this.lastAlerted.get(key) ?? 0;

      if (Date.now() - lastTime < this.cooldownMs) continue;

      this.lastAlerted.set(key, Date.now());
      await this.notify(alert);

      // Persist alert
      if (alert.budget) {
        this.storage.insertAlert({
          budgetId: alert.budget.id,
          triggeredAt: new Date(),
          currentSpend: alert.currentSpend ?? 0,
          budgetAmount: alert.budget.amount,
          notifiedVia: 'terminal',
        });
      }
    }
  }

  private async notify(alert: AlertContext): Promise<void> {
    const config = loadConfig();

    if (config.alerts.terminal) {
      terminalNotify(alert);
    }

    if (config.alerts.system_notification) {
      systemNotify(alert);
    }

    if (config.alerts.slack_webhook) {
      await slackNotify(alert, config.alerts.slack_webhook);
    }
  }
}
