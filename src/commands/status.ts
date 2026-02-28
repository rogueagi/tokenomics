import chalk from 'chalk';
import { SQLiteStorage } from '../storage/sqlite.js';
import { formatCurrency, formatTokens } from '../utils/formatter.js';

export async function statusCommand(): Promise<void> {
  const storage = new SQLiteStorage();
  const now = new Date();

  // Today
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todaySpend = storage.getTotalSpend(todayStart, now);
  const todayEvents = storage.getEventsByDateRange(todayStart, now);

  // This week (starting Sunday)
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const weekSpend = storage.getTotalSpend(weekStart, now);

  // This month
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthSpend = storage.getTotalSpend(monthStart, now);

  // Budgets
  const budgets = storage.getBudgets();

  console.log(chalk.bold('\n  tokenomics status\n'));
  console.log(`  ${chalk.gray('Today')}       ${chalk.bold.green(formatCurrency(todaySpend))}  (${todayEvents.length} events)`);

  if (todayEvents.length > 0) {
    const totalInput = todayEvents.reduce((s, e) => s + e.inputTokens, 0);
    const totalOutput = todayEvents.reduce((s, e) => s + e.outputTokens, 0);
    console.log(`              ${chalk.gray('Input:')} ${formatTokens(totalInput)}  ${chalk.gray('Output:')} ${formatTokens(totalOutput)}`);
  }

  console.log(`  ${chalk.gray('This Week')}   ${chalk.bold(formatCurrency(weekSpend))}`);
  console.log(`  ${chalk.gray('This Month')}  ${chalk.bold(formatCurrency(monthSpend))}`);

  if (budgets.length > 0) {
    console.log();
    for (const budget of budgets) {
      const current = storage.getCurrentSpendForBudget(budget);
      const ratio = budget.amount > 0 ? current / budget.amount : 0;
      const barLength = 20;
      const filled = Math.min(barLength, Math.round(ratio * barLength));
      const empty = barLength - filled;
      const color = ratio >= 1 ? chalk.red : ratio >= 0.8 ? chalk.yellow : chalk.green;
      const bar = color('\u2588'.repeat(filled)) + chalk.gray('\u2591'.repeat(empty));
      console.log(`  ${chalk.gray(budget.period.padEnd(10))} ${bar}  ${formatCurrency(current)} / ${formatCurrency(budget.amount)}  (${Math.round(ratio * 100)}%)`);
    }
  }

  console.log();
  storage.close();
}
