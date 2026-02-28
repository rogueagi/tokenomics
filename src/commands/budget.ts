import chalk from 'chalk';
import { SQLiteStorage } from '../storage/sqlite.js';
import { formatCurrency } from '../utils/formatter.js';
import { log } from '../utils/logger.js';

export interface BudgetSetOptions {
  daily?: string;
  weekly?: string;
  monthly?: string;
}

export async function budgetSetCommand(options: BudgetSetOptions): Promise<void> {
  const storage = new SQLiteStorage();

  if (options.daily) {
    storage.setBudget('daily', parseFloat(options.daily));
    log.success(`Daily budget set to ${formatCurrency(parseFloat(options.daily))}`);
  }

  if (options.weekly) {
    storage.setBudget('weekly', parseFloat(options.weekly));
    log.success(`Weekly budget set to ${formatCurrency(parseFloat(options.weekly))}`);
  }

  if (options.monthly) {
    storage.setBudget('monthly', parseFloat(options.monthly));
    log.success(`Monthly budget set to ${formatCurrency(parseFloat(options.monthly))}`);
  }

  if (!options.daily && !options.weekly && !options.monthly) {
    log.warn('Specify at least one: --daily, --weekly, or --monthly');
  }

  storage.close();
}

export async function budgetStatusCommand(): Promise<void> {
  const storage = new SQLiteStorage();
  const budgets = storage.getBudgets();

  if (budgets.length === 0) {
    console.log(chalk.gray('\n  No budgets configured. Use "tokenomics budget set --daily 20" to set one.\n'));
    storage.close();
    return;
  }

  console.log(chalk.bold('\n  tokenomics budget status\n'));

  for (const budget of budgets) {
    const current = storage.getCurrentSpendForBudget(budget);
    const ratio = budget.amount > 0 ? current / budget.amount : 0;
    const barLength = 25;
    const filled = Math.min(barLength, Math.round(ratio * barLength));
    const empty = barLength - filled;
    const color = ratio >= 1 ? chalk.red : ratio >= 0.8 ? chalk.yellow : chalk.green;
    const bar = color('\u2588'.repeat(filled)) + chalk.gray('\u2591'.repeat(empty));
    const pct = Math.round(ratio * 100);

    console.log(`  ${chalk.bold(budget.period.padEnd(10))} ${bar}  ${formatCurrency(current)} / ${formatCurrency(budget.amount)}  (${pct}%)`);

    if (ratio >= 1) {
      console.log(chalk.red(`             Budget exceeded by ${formatCurrency(current - budget.amount)}`));
    } else if (ratio >= budget.alertThreshold) {
      console.log(chalk.yellow(`             Approaching limit (${formatCurrency(budget.amount - current)} remaining)`));
    }
  }

  console.log();
  storage.close();
}
