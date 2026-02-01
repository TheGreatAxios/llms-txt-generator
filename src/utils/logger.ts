import chalk from 'chalk';

type LogLevel = 'info' | 'success' | 'warn' | 'error' | 'debug';

let verbose = false;

export function setVerbose(value: boolean): void {
  verbose = value;
}

export function log(level: LogLevel, message: string): void {
  const timestamp = new Date().toISOString().split('T')[1].slice(0, 8);

  switch (level) {
    case 'info':
      console.log(chalk.blue('ℹ'), chalk.dim(`[${timestamp}]`), message);
      break;
    case 'success':
      console.log(chalk.green('✓'), chalk.dim(`[${timestamp}]`), message);
      break;
    case 'warn':
      console.log(chalk.yellow('⚠'), chalk.dim(`[${timestamp}]`), chalk.yellow(message));
      break;
    case 'error':
      console.log(chalk.red('✗'), chalk.dim(`[${timestamp}]`), chalk.red(message));
      break;
    case 'debug':
      if (verbose) {
        console.log(chalk.dim('○'), chalk.dim(`[${timestamp}]`), chalk.dim(message));
      }
      break;
  }
}

export const logger = {
  info: (message: string) => log('info', message),
  success: (message: string) => log('success', message),
  warn: (message: string) => log('warn', message),
  error: (message: string) => log('error', message),
  debug: (message: string) => log('debug', message),
};
