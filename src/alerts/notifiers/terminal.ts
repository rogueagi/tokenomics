import chalk from 'chalk';
import { type AlertContext } from '../index.js';

export function terminalNotify(alert: AlertContext): void {
  const prefix =
    alert.severity === 'critical' ? chalk.bgRed.white.bold(' ALERT ') : chalk.bgYellow.black.bold(' WARN ');

  console.log(`\n${prefix} ${alert.message}\n`);
}
