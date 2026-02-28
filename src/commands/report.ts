import chalk from 'chalk';
import { SQLiteStorage } from '../storage/sqlite.js';
import { formatCurrency, formatTokens } from '../utils/formatter.js';

export interface ReportOptions {
  period: string;
  format: string;
  by: string;
}

export async function reportCommand(options: ReportOptions): Promise<void> {
  const storage = new SQLiteStorage();
  const { start, end } = parsePeriod(options.period);

  const total = storage.getTotalSpend(start, end);
  const byTool = storage.getSpendByTool(start, end);
  const byModel = storage.getSpendByModel(start, end);
  const byLabel = storage.getSpendByLabel(start, end);

  if (options.format === 'json') {
    console.log(JSON.stringify({ period: options.period, start, end, total, byTool, byModel, byLabel }, null, 2));
    storage.close();
    return;
  }

  if (options.format === 'csv') {
    const data = options.by === 'model' ? byModel : options.by === 'label' ? byLabel : byTool;
    const header = options.by === 'label' ? 'label,cost,events' : `${options.by},cost,input_tokens,output_tokens,events`;
    console.log(header);
    for (const row of data) {
      if ('label' in row) {
        console.log(`${row.label},${row.totalCost.toFixed(4)},${row.eventCount}`);
      } else {
        const key = 'tool' in row ? row.tool : (row as { model: string }).model;
        console.log(`${key},${(row as { totalCost: number }).totalCost.toFixed(4)},${(row as { totalInputTokens: number }).totalInputTokens},${(row as { totalOutputTokens: number }).totalOutputTokens},${(row as { eventCount: number }).eventCount}`);
      }
    }
    storage.close();
    return;
  }

  // Table format (default)
  console.log(chalk.bold(`\n  tokenomics report — ${options.period}\n`));
  console.log(`  ${chalk.gray('Period:')} ${start.toISOString().split('T')[0]} to ${end.toISOString().split('T')[0]}`);
  console.log(`  ${chalk.gray('Total:')}  ${chalk.bold.green(formatCurrency(total))}\n`);

  const data =
    options.by === 'model' ? byModel.map((r) => ({ name: r.model, ...r }))
    : options.by === 'label' ? byLabel.map((r) => ({ name: r.label, totalCost: r.totalCost, totalInputTokens: 0, totalOutputTokens: 0, eventCount: r.eventCount }))
    : byTool.map((r) => ({ name: r.tool, ...r }));

  if (data.length === 0) {
    console.log(chalk.gray('  No data for this period.\n'));
    storage.close();
    return;
  }

  // Print table header
  console.log(
    `  ${chalk.gray(options.by.toUpperCase().padEnd(25))} ${chalk.gray('COST'.padStart(12))} ${chalk.gray('INPUT'.padStart(12))} ${chalk.gray('OUTPUT'.padStart(12))} ${chalk.gray('EVENTS'.padStart(8))}`,
  );
  console.log(chalk.gray('  ' + '-'.repeat(71)));

  for (const row of data) {
    console.log(
      `  ${row.name.padEnd(25)} ${formatCurrency(row.totalCost).padStart(12)} ${formatTokens(row.totalInputTokens).padStart(12)} ${formatTokens(row.totalOutputTokens).padStart(12)} ${String(row.eventCount).padStart(8)}`,
    );
  }

  console.log();
  storage.close();
}

function parsePeriod(period: string): { start: Date; end: Date } {
  const end = new Date();
  let start: Date;

  const match = period.match(/^(\d+)(d|w|m)$/);
  if (match) {
    const num = parseInt(match[1]);
    const unit = match[2];
    start = new Date(end);
    if (unit === 'd') start.setDate(start.getDate() - num);
    else if (unit === 'w') start.setDate(start.getDate() - num * 7);
    else if (unit === 'm') start.setMonth(start.getMonth() - num);
  } else if (period.match(/^\d{4}-\d{2}$/)) {
    // YYYY-MM format
    const [year, month] = period.split('-').map(Number);
    start = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
    return { start, end: monthEnd };
  } else {
    // Default: last 7 days
    start = new Date(end);
    start.setDate(start.getDate() - 7);
  }

  return { start, end };
}
