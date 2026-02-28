import chalk from 'chalk';
import { loadConfig, setConfigValue, getConfigPath } from '../utils/config.js';
import { log } from '../utils/logger.js';

export function configSetup(): void {
  const config = loadConfig();
  const configPath = getConfigPath();

  console.log(chalk.bold('\ntokenomics configuration\n'));
  console.log(chalk.gray(`Config file: ${configPath}\n`));

  console.log(chalk.bold('Tools:'));
  console.log(`  Claude Code:    ${config.tools.claude_code.enabled ? chalk.green('enabled') : chalk.gray('disabled')}  (${config.tools.claude_code.log_path})`);
  console.log(`  Cursor:         ${config.tools.cursor.enabled ? chalk.green('enabled') : chalk.gray('disabled')}`);
  console.log(`  Anthropic API:  ${config.tools.anthropic_api.enabled ? chalk.green('enabled') : chalk.gray('disabled')}  ${config.tools.anthropic_api.api_key ? chalk.gray('(key set)') : ''}`);
  console.log(`  OpenAI API:     ${config.tools.openai_api.enabled ? chalk.green('enabled') : chalk.gray('disabled')}  ${config.tools.openai_api.api_key ? chalk.gray('(key set)') : ''}`);

  console.log(chalk.bold('\nBudgets:'));
  console.log(`  Daily:   ${config.budgets.daily != null ? '$' + config.budgets.daily : chalk.gray('not set')}`);
  console.log(`  Weekly:  ${config.budgets.weekly != null ? '$' + config.budgets.weekly : chalk.gray('not set')}`);
  console.log(`  Monthly: ${config.budgets.monthly != null ? '$' + config.budgets.monthly : chalk.gray('not set')}`);

  console.log(chalk.bold('\nAlerts:'));
  console.log(`  Terminal:     ${config.alerts.terminal ? chalk.green('on') : chalk.gray('off')}`);
  console.log(`  System:       ${config.alerts.system_notification ? chalk.green('on') : chalk.gray('off')}`);
  console.log(`  Slack:        ${config.alerts.slack_webhook ? chalk.green('configured') : chalk.gray('not set')}`);
  console.log(`  Threshold:    ${Math.round(config.alerts.threshold * 100)}%`);

  console.log(chalk.bold('\nDashboard:'));
  console.log(`  Port:         ${config.dashboard.port}`);
  console.log(`  Auto-open:    ${config.dashboard.auto_open ? 'yes' : 'no'}`);

  console.log(chalk.gray('\nUse "tokenomics config set <key> <value>" to update settings.'));
  console.log(chalk.gray('Examples:'));
  console.log(chalk.gray('  tokenomics config set budgets.daily 20'));
  console.log(chalk.gray('  tokenomics config set anthropic.key sk-ant-...'));
  console.log(chalk.gray('  tokenomics config set alerts.slack https://hooks.slack.com/...'));
  console.log();
}

export function configSet(key: string, value: string): void {
  setConfigValue(key, value);
  log.success(`Set ${key} = ${value}`);
}
