// Core type definitions

export type LlmProvider = 'lmstudio' | 'ollama' | 'openai' | 'anthropic' | 'custom';

export type InputMode = 'local' | 'web';

export interface LlmConfig {
  provider: LlmProvider;
  endpoint?: string;
  model: string;
  apiKey?: string;
}

export interface InputConfig {
  mode: InputMode;
  paths?: string[];
  url?: string;
  includePatterns?: string[];
  excludePatterns?: string[];
}

export interface OutputConfig {
  path: string;
}

export interface CrawlerConfig {
  maxDepth?: number;
  followLinks?: boolean;
}

export interface Config {
  llm: LlmConfig;
  input: InputConfig;
  output: OutputConfig;
  crawler?: CrawlerConfig;
}

export interface CodebaseAnalysis {
  purpose: string;
  components: string[];
  importantFiles: string[];
  exports: Record<string, string[]>;
  imports: Record<string, string[]>;
  functions: Record<string, FunctionInfo[]>;
  classes: Record<string, ClassInfo[]>;
}

export interface FunctionInfo {
  name: string;
  parameters: string[];
  returnType?: string;
  description?: string;
}

export interface ClassInfo {
  name: string;
  extends?: string;
  implements?: string[];
  methods: string[];
  properties: string[];
}

export interface LlmsTxtSection {
  title: string;
  content: string;
  priority: number;
}

export interface LlmsTxtContent {
  title: string;
  description: string;
  sections: LlmsTxtSection[];
}
