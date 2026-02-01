#!/usr/bin/env bun

import { Command } from 'commander';
import chalk from 'chalk';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { loadConfig, type ConfigInput } from './config.js';
import { generate } from './generators/index.js';
import { logger, setVerbose } from './utils/logger.js';
import { installGitHook, uninstallGitHook } from './integrations/github-hook.js';
import { printNpmScripts } from './integrations/npm-scripts.js';
import { PROVIDERS } from './llm/providers.js';

const program = new Command();

program
  .name('llms-txt')
  .description('Generate llms.txt files from local codebases or websites')
  .version('0.1.0');

program
  .command('generate')
  .description('Generate llms.txt file')
  .option('--mode <mode>', 'Input mode: local or web', 'local')
  .option('--path <paths...>', 'Paths to analyze (local mode)', ['.'])
  .option('--url <url>', 'URL to crawl (web mode)')
  .option('--output <path>', 'Output file path', './llms.txt')
  .option('--llm.provider <provider>', 'LLM provider')
  .option('--llm.endpoint <endpoint>', 'Custom LLM endpoint')
  .option('--llm.model <model>', 'LLM model to use')
  .option('--llm.apiKey <key>', 'LLM API key')
  .option('--include <patterns...>', 'Include patterns')
  .option('--exclude <patterns...>', 'Exclude patterns')
  .option('--config, -c <path>', 'Config file path')
  .option('--verbose, -v', 'Verbose output')
  .option('--dry-run', 'Show output without writing file')
  .action(async (options) => {
    if (options.verbose) setVerbose(true);

    try {
      const cliConfig: ConfigInput = {
        llm: {
          provider: options.llm?.provider,
          endpoint: options.llm?.endpoint,
          model: options.llm?.model,
          apiKey: options.llm?.apiKey,
        },
        input: {
          mode: options.mode,
          paths: options.path,
          url: options.url,
          includePatterns: options.include,
          excludePatterns: options.exclude,
        },
        output: {
          path: options.output,
        },
      };

      const config = await loadConfig(cliConfig);

      logger.info('Generating llms.txt...');
      logger.debug(`Mode: ${config.input.mode}`);
      logger.debug(`LLM: ${config.llm.provider}/${config.llm.model}`);

      const content = await generate(config);

      if (options.dryRun) {
        console.log(chalk.dim('\n--- Dry-run output ---\n'));
        console.log(content);
        console.log(chalk.dim('\n--- End of output ---\n'));
      } else {
        const outputPath = resolve(config.output.path);
        await writeFile(outputPath, content, 'utf-8');
        logger.success(`llms.txt generated at ${outputPath}`);
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('init')
  .description('Initialize configuration file')
  .option('--global', 'Create global config')
  .action(async (options) => {
    const configPath = options.global
      ? join(homedir(), '.config', 'llms-txt', 'config.json')
      : join(process.cwd(), '.llms-txtrc.json');

    const defaultConfig = {
      llm: {
        provider: 'lmstudio',
        model: 'glm-4.7-flash',
      },
      input: {
        mode: 'local',
        includePatterns: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx', '**/*.md'],
        excludePatterns: ['node_modules/**', 'dist/**', 'build/**', '.git/**'],
      },
      output: {
        path: './llms.txt',
      },
    };

    await writeFile(configPath, JSON.stringify(defaultConfig, null, 2));
    logger.success(`Config file created at ${configPath}`);
  });

program
  .command('hook')
  .description('Manage git pre-commit hooks')
  .argument('<action>', 'Action: install or uninstall')
  .option('--strict', 'Fail commit on generation error')
  .option('--no-fast', 'Always run (skip change detection)')
  .action(async (action, options) => {
    try {
      if (action === 'install') {
        await installGitHook({
          strict: options.strict,
          fastMode: options.fast,
        });
      } else if (action === 'uninstall') {
        await uninstallGitHook();
      } else {
        logger.error(`Unknown action: ${action}`);
        process.exit(1);
      }
    } catch (error) {
      logger.error(error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('npm-scripts')
  .description('Generate NPM scripts for package.json')
  .option('--output <path>', 'Output file path', './llms.txt')
  .option('--mode <mode>', 'Input mode', 'local')
  .action((options) => {
    printNpmScripts({
      output: options.output,
      mode: options.mode,
    });
  });

program
  .command('providers')
  .description('List available LLM providers')
  .action(() => {
    console.log('\nAvailable LLM Providers:\n');

    for (const [key, info] of Object.entries(PROVIDERS)) {
      console.log(`  ${chalk.cyan(key.padEnd(12))} ${info.displayName}`);
      console.log(`              ${chalk.dim(info.defaultEndpoint || '(custom)')}`);
      if (info.requiresApiKey) {
        console.log(`              ${chalk.yellow('Requires API key')}`);
      }
      console.log();
    }
  });

export async function cli(): Promise<void> {
  await program.parseAsync(process.argv);
}

if (import.meta.main) {
  cli().catch((error) => {
    console.error(chalk.red('Error:'), error.message);
    process.exit(1);
  });
}
