import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { z } from 'zod';
import type { Config } from './types.js';

// Zod schema for validation
const LlmConfigSchema = z.object({
  provider: z.enum(['lmstudio', 'ollama', 'openai', 'anthropic', 'custom']),
  endpoint: z.string().url().optional(),
  model: z.string(),
  apiKey: z.string().optional(),
});

const InputConfigSchema = z.object({
  mode: z.enum(['local', 'web']),
  paths: z.array(z.string()).optional(),
  url: z.string().url().optional(),
  includePatterns: z.array(z.string()).optional(),
  excludePatterns: z.array(z.string()).optional(),
});

const OutputConfigSchema = z.object({
  path: z.string(),
});

const CrawlerConfigSchema = z.object({
  maxDepth: z.number().int().positive().optional(),
  followLinks: z.boolean().optional(),
});

const ConfigSchema = z.object({
  llm: LlmConfigSchema,
  input: InputConfigSchema,
  output: OutputConfigSchema,
  crawler: CrawlerConfigSchema.optional(),
});

export type ConfigInput = z.input<typeof ConfigSchema>;

// Default endpoints for known providers
const DEFAULT_ENDPOINTS = {
  lmstudio: 'http://localhost:1234/v1',
  ollama: 'http://localhost:11434/v1',
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
} as const;

// Default configuration
const DEFAULT_CONFIG: Config = {
  llm: {
    provider: 'lmstudio',
    endpoint: DEFAULT_ENDPOINTS.lmstudio,
    model: 'glm-4.7-flash',
  },
  input: {
    mode: 'local',
    paths: ['.'],
    includePatterns: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx', '**/*.md'],
    excludePatterns: ['node_modules/**', 'dist/**', 'build/**', '.git/**'],
  },
  output: {
    path: './llms.txt',
  },
  crawler: {
    maxDepth: 3,
    followLinks: true,
  },
};

/**
 * Get global config path
 */
function getGlobalConfigPath(): string {
  return join(homedir(), '.config', 'llms-txt', 'config.json');
}

/**
 * Get local config path
 */
function getLocalConfigPath(cwd: string): string {
  return join(cwd, '.llms-txtrc.json');
}

/**
 * Load and parse a JSON config file
 */
async function loadConfigFile(path: string): Promise<Partial<ConfigInput> | null> {
  if (!existsSync(path)) {
    return null;
  }

  try {
    const content = await readFile(path, 'utf-8');
    const parsed = JSON.parse(content);
    return ConfigSchema.partial().parse(parsed);
  } catch (error) {
    throw new Error(`Failed to load config from ${path}: ${error}`);
  }
}

/**
 * Merge configs with priority: CLI args > local > global > defaults
 */
function mergeConfigs(
  cliConfig: Partial<ConfigInput>,
  localConfig: Partial<ConfigInput> | null,
  globalConfig: Partial<ConfigInput> | null,
  defaults: Config,
): Config {
  const merged = {
    llm: {
      ...defaults.llm,
      ...globalConfig?.llm,
      ...localConfig?.llm,
      ...cliConfig.llm,
    },
    input: {
      ...defaults.input,
      ...globalConfig?.input,
      ...localConfig?.input,
      ...cliConfig.input,
    },
    output: {
      ...defaults.output,
      ...globalConfig?.output,
      ...localConfig?.output,
      ...cliConfig.output,
    },
    crawler: {
      ...defaults.crawler,
      ...globalConfig?.crawler,
      ...localConfig?.crawler,
      ...cliConfig.crawler,
    },
  };

  // Auto-set endpoint if not provided for known providers
  if (merged.llm.provider !== 'custom' && !merged.llm.endpoint) {
    merged.llm.endpoint = DEFAULT_ENDPOINTS[merged.llm.provider];
  }

  return merged as Config;
}

/**
 * Load configuration from all sources with proper priority
 */
export async function loadConfig(
  cliConfig: Partial<ConfigInput> = {},
  cwd: string = process.cwd(),
): Promise<Config> {
  const globalConfig = await loadConfigFile(getGlobalConfigPath());
  const localConfig = await loadConfigFile(getLocalConfigPath(cwd));

  return mergeConfigs(cliConfig, localConfig, globalConfig, DEFAULT_CONFIG);
}

/**
 * Validate a config object
 */
export function validateConfig(config: unknown): Config {
  return ConfigSchema.parse(config);
}
