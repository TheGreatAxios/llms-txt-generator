import { readTextFile, findFiles, isTypeScriptFile, isMarkdownFile } from '../utils/fs.js';
import { parseTypeScriptFile } from '../parsers/typescript.js';
import { parseMarkdown } from '../parsers/markdown.js';
import { createLlmClient, parseJsonResponse, withRetry } from '../llm/client.js';
import { ANALYSIS_PROMPT, GENERATION_PROMPT } from '../llm/prompts.js';
import type { Config, CodebaseAnalysis } from '../types.js';

/**
 * Generate llms.txt from local codebase
 */
export async function generateFromLocal(config: Config): Promise<string> {
  const { paths, includePatterns, excludePatterns } = config.input;

  // Find all matching files
  const allFiles: string[] = [];
  for (const path of paths ?? ['.']) {
    const files = await findFiles(path, includePatterns ?? [], excludePatterns ?? []);
    allFiles.push(...files);
  }

  if (allFiles.length === 0) {
    throw new Error('No files found matching the specified patterns');
  }

  // Group files by type
  const typeScriptFiles = allFiles.filter(isTypeScriptFile);
  const markdownFiles = allFiles.filter(isMarkdownFile);

  // Read and analyze files
  const analysis = await analyzeCodebase(typeScriptFiles, markdownFiles);

  // Generate llms.txt using LLM
  return await generateLlmsTxt(analysis, config);
}

/**
 * Analyze codebase and extract key information
 */
async function analyzeCodebase(
  typeScriptFiles: string[],
  markdownFiles: string[],
): Promise<CodebaseAnalysis> {
  const analysis: CodebaseAnalysis = {
    purpose: '',
    components: [],
    importantFiles: [],
    exports: {},
    imports: {},
    functions: {},
    classes: {},
  };

  // Analyze TypeScript files
  for (const file of typeScriptFiles) {
    try {
      const content = await readTextFile(file);
      const result = parseTypeScriptFile(file, content);

      analysis.exports[file] = result.exports;
      analysis.functions[file] = result.functions;
      analysis.classes[file] = result.classes;

      // Track important files
      if (result.exports.length > 0 || result.functions.length > 0) {
        analysis.importantFiles.push(file);
      }
    } catch (error) {
      console.warn(`Failed to analyze ${file}:`, error);
    }
  }

  // Analyze markdown files
  for (const file of markdownFiles) {
    try {
      const content = await readTextFile(file);
      const { title, sections } = parseMarkdown(content);

      // README is usually the primary documentation
      if (file.toLowerCase().includes('readme')) {
        analysis.purpose = title;
        analysis.components.push(
          ...sections.map((s) => `${title}: ${s.title}`).filter(Boolean),
        );
      }
    } catch (error) {
      console.warn(`Failed to analyze ${file}:`, error);
    }
  }

  return analysis;
}

/**
 * Generate llms.txt content using LLM
 */
async function generateLlmsTxt(
  analysis: CodebaseAnalysis,
  config: Config,
): Promise<string> {
  const client = createLlmClient(config.llm);

  // Stage 1: Analysis via LLM
  const analysisPrompt = `${ANALYSIS_PROMPT}

Codebase analysis:
${JSON.stringify(analysis, null, 2)}`;

  const analysisResponse = await withRetry(async () =>
    client.chat.completions.create({
      model: config.llm.model,
      messages: [{ role: 'user', content: analysisPrompt }],
      temperature: 0.3,
      max_tokens: 4096,
    }),
  );

  const analysisText = analysisResponse.choices[0]?.message?.content ?? '';
  const parsedAnalysis = parseJsonResponse<CodebaseAnalysis>(analysisText);

  if (!parsedAnalysis.success) {
    throw new Error(`Failed to parse LLM analysis: ${parsedAnalysis.error}`);
  }

  // Stage 2: Generate final llms.txt
  const generationPrompt = GENERATION_PROMPT(JSON.stringify(parsedAnalysis.data, null, 2));

  const generationResponse = await withRetry(async () =>
    client.chat.completions.create({
      model: config.llm.model,
      messages: [{ role: 'user', content: generationPrompt }],
      temperature: 0.5,
      max_tokens: 8192,
    }),
  );

  return generationResponse.choices[0]?.message?.content ?? '';
}
