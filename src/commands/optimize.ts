import chalk from 'chalk';
import { SQLiteStorage } from '../storage/sqlite.js';
import { generateSuggestions } from '../analysis/optimizer.js';
import { formatCurrency } from '../utils/formatter.js';

export async function optimizeCommand(): Promise<void> {
  const storage = new SQLiteStorage();

  const daysBack = 30;
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - daysBack);

  const events = storage.getEventsByDateRange(start, end);
  const suggestions = generateSuggestions(events, daysBack);

  const totalSpend = events.reduce((s, e) => s + e.cost, 0);
  const totalSavings = suggestions.reduce((s, sug) => s + sug.estimatedMonthlySavings, 0);

  console.log(chalk.bold('\n  tokenomics — Optimization Report\n'));
  console.log(chalk.gray(`  Based on your last ${daysBack} days of usage:`));
  console.log(chalk.gray(`  Current monthly spend: ${formatCurrency(totalSpend * (30 / daysBack))}\n`));

  if (suggestions.length === 0) {
    console.log(chalk.green('  No optimization suggestions at this time. Your usage patterns look efficient.\n'));
    storage.close();
    return;
  }

  for (let i = 0; i < suggestions.length; i++) {
    const s = suggestions[i];
    const num = chalk.bold(`${i + 1}.`);
    const title = chalk.bold.cyan(s.title.toUpperCase());
    const savings = chalk.green(`Save ~${formatCurrency(s.estimatedMonthlySavings)}/mo`);

    console.log(`  ${num} ${title}    ${savings}`);
    console.log(`     ${chalk.gray(s.description)}`);
    console.log();
  }

  console.log(
    chalk.bold(`  Estimated total monthly savings: ${chalk.green(formatCurrency(totalSavings))} (${totalSpend > 0 ? Math.round((totalSavings / (totalSpend * (30 / daysBack))) * 100) : 0}% of current spend)`),
  );
  console.log();

  storage.close();
}
