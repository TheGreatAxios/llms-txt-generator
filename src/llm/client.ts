import OpenAI from 'openai';
import type { LlmConfig } from '../types.js';

/**
 * Create an OpenAI client configured for the specified provider
 */
export function createLlmClient(config: LlmConfig): OpenAI {
  const baseURL = config.endpoint;
  const apiKey = config.apiKey ?? 'no-key-needed'; // Local LLMs may not require keys

  return new OpenAI({
    baseURL,
    apiKey,
  });
}

/**
 * Chat completion options
 */
export interface ChatOptions {
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

/**
 * Response parser for structured JSON output
 */
export interface ParsedResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Parse JSON from LLM response (handles markdown code blocks)
 */
export function parseJsonResponse<T>(text: string): ParsedResponse<T> {
  // Try direct parse first
  try {
    const data = JSON.parse(text) as T;
    return { success: true, data };
  } catch {
    // Try extracting from markdown code blocks
    const jsonMatch = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
    if (jsonMatch) {
      try {
        const data = JSON.parse(jsonMatch[1]) as T;
        return { success: true, data };
      } catch {
        return {
          success: false,
          error: 'Failed to parse JSON from markdown code block',
        };
      }
    }
    return { success: false, error: 'No valid JSON found in response' };
  }
}

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxRetries: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  initialDelay: 1000,
  maxDelay: 10000,
  backoffMultiplier: 2,
};

/**
 * Execute with exponential backoff retry
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = DEFAULT_RETRY_CONFIG,
): Promise<T> {
  let lastError: Error | undefined;
  let delay = config.initialDelay;

  for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt === config.maxRetries) {
        throw lastError;
      }

      // Wait before retry
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay = Math.min(delay * config.backoffMultiplier, config.maxDelay);
    }
  }

  throw lastError ?? new Error('Retry failed');
}
