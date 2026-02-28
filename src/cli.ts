import { Command } from 'commander';
import { trackCommand } from './commands/track.js';
import { statusCommand } from './commands/status.js';
import { reportCommand } from './commands/report.js';
import { budgetSetCommand, budgetStatusCommand } from './commands/budget.js';
import { optimizeCommand } from './commands/optimize.js';
import { dashboardCommand } from './commands/dashboard.js';
import { configSetup, configSet } from './commands/config.js';

export function run(): void {
  const program = new Command();

  program
    .name('tokenomics')
    .description('Know what your AI costs.')
    .version('0.1.0');

  program
    .command('track')
    .description('Start tracking token usage across all configured tools')
    .option('-l, --label <label>', 'Label for this tracking session')
    .option('--no-ui', 'Disable terminal UI')
    .action((options) => {
      trackCommand(options);
    });

  program
    .command('status')
    .description('Show current session status')
    .action(() => {
      statusCommand();
    });

  program
    .command('report')
    .description('Generate a cost report')
    .option('-p, --period <period>', 'Time period (e.g., 7d, 30d, 1m)', '7d')
    .option('-f, --format <format>', 'Output format (table, csv, json)', 'table')
    .option('-b, --by <groupBy>', 'Group by (tool, model, label)', 'tool')
    .action((options) => {
      reportCommand(options);
    });

  const budget = program
    .command('budget')
    .description('Manage spending budgets');

  budget
    .command('set')
    .description('Set a spending budget')
    .option('-d, --daily <amount>', 'Daily budget in USD')
    .option('-w, --weekly <amount>', 'Weekly budget in USD')
    .option('-m, --monthly <amount>', 'Monthly budget in USD')
    .action((options) => {
      budgetSetCommand(options);
    });

  budget
    .command('status')
    .description('Show current budget status')
    .action(() => {
      budgetStatusCommand();
    });

  program
    .command('optimize')
    .description('Show optimization suggestions based on usage patterns')
    .action(() => {
      optimizeCommand();
    });

  program
    .command('dashboard')
    .description('Launch the web dashboard')
    .option('-p, --port <port>', 'Port number', '3847')
    .option('--no-open', 'Do not auto-open in browser')
    .action((options) => {
      dashboardCommand(options);
    });

  const config = program
    .command('config')
    .description('Configure tool connections and settings');

  config
    .action(() => {
      configSetup();
    });

  config
    .command('set')
    .description('Set a configuration value')
    .argument('<key>', 'Config key (dot-notation, e.g., budgets.daily)')
    .argument('<value>', 'Value to set')
    .action((key: string, value: string) => {
      configSet(key, value);
    });

  program.parse();
}
