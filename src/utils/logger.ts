import chalk from 'chalk';

const isDebug = () => !!process.env['TOKENOMICS_DEBUG'];

export const log = {
  info: (msg: string) => console.log(chalk.blue('info') + '  ' + msg),
  warn: (msg: string) => console.log(chalk.yellow('warn') + '  ' + msg),
  error: (msg: string) => console.log(chalk.red('error') + ' ' + msg),
  success: (msg: string) => console.log(chalk.green('ok') + '    ' + msg),
  debug: (msg: string) => {
    if (isDebug()) console.log(chalk.gray('debug') + ' ' + msg);
  },
};
