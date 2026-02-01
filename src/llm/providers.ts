import type { LlmProvider, LlmConfig } from '../types.js';

/**
 * Known provider configurations
 */
export interface ProviderInfo {
  name: LlmProvider;
  displayName: string;
  defaultEndpoint: string;
  requiresApiKey: boolean;
  popularModels: string[];
}

export const PROVIDERS: Record<LlmProvider, ProviderInfo> = {
  lmstudio: {
    name: 'lmstudio',
    displayName: 'LM Studio',
    defaultEndpoint: 'http://localhost:1234/v1',
    requiresApiKey: false,
    popularModels: ['glm-4.7-flash', 'llama-3.2-3b-instruct', 'mistral-7b-instruct'],
  },
  ollama: {
    name: 'ollama',
    displayName: 'Ollama',
    defaultEndpoint: 'http://localhost:11434/v1',
    requiresApiKey: false,
    popularModels: ['llama3.2', 'mistral', 'codellama', 'deepseek-coder'],
  },
  openai: {
    name: 'openai',
    displayName: 'OpenAI',
    defaultEndpoint: 'https://api.openai.com/v1',
    requiresApiKey: true,
    popularModels: ['gpt-4o', 'gpt-4o-mini', 'o1-mini', 'o1-preview'],
  },
  anthropic: {
    name: 'anthropic',
    displayName: 'Anthropic',
    defaultEndpoint: 'https://api.anthropic.com/v1',
    requiresApiKey: true,
    popularModels: ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022'],
  },
  custom: {
    name: 'custom',
    displayName: 'Custom Endpoint',
    defaultEndpoint: '',
    requiresApiKey: false,
    popularModels: [],
  },
};

/**
 * Get provider info
 */
export function getProviderInfo(provider: LlmProvider): ProviderInfo {
  return PROVIDERS[provider];
}

/**
 * Resolve endpoint with fallback to default
 */
export function resolveEndpoint(config: LlmConfig): string {
  if (config.endpoint) {
    return config.endpoint;
  }

  const provider = PROVIDERS[config.provider];
  if (provider.defaultEndpoint) {
    return provider.defaultEndpoint;
  }

  throw new Error(`No endpoint configured for provider: ${config.provider}`);
}

/**
 * Validate config has required fields
 */
export function validateProviderConfig(config: LlmConfig): void {
  const provider = PROVIDERS[config.provider];

  if (provider.requiresApiKey && !config.apiKey) {
    throw new Error(`${provider.displayName} requires an API key. Set --llm.apiKey or use environment variable.`);
  }

  if (config.provider === 'custom' && !config.endpoint) {
    throw new Error('Custom provider requires --llm.endpoint to be set.');
  }
}

/**
 * Get all available providers
 */
export function getAvailableProviders(): ProviderInfo[] {
  return Object.values(PROVIDERS);
}
