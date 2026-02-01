import { readFile, stat, readdir } from 'node:fs/promises';
import { join, relative, isAbsolute } from 'node:path';
import { glob } from 'glob';

export async function fileExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

export async function isDirectory(path: string): Promise<boolean> {
  try {
    const stats = await stat(path);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

export async function readTextFile(path: string): Promise<string> {
  return await readFile(path, 'utf-8');
}

/**
 * Find files matching patterns, respecting exclusions
 */
export async function findFiles(
  basePath: string,
  includePatterns: string[],
  excludePatterns: string[],
): Promise<string[]> {
  const results: string[] = [];

  for (const pattern of includePatterns) {
    const patternPath = isAbsolute(pattern) ? pattern : join(basePath, pattern);
    const files = await glob(patternPath, {
      absolute: true,
      nodir: true,
    });

    for (const file of files) {
      const relativePath = relative(basePath, file);

      // Check exclusions
      const isExcluded = excludePatterns.some((excludePattern) => {
        const excludePath = isAbsolute(excludePattern)
          ? excludePattern
          : join(basePath, excludePattern);
        const globPattern = excludePath.replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*');
        return new RegExp(globPattern).test(file);
      });

      if (!isExcluded) {
        results.push(file);
      }
    }
  }

  // Dedupe
  return [...new Set(results)];
}

/**
 * Get file extension
 */
export function getExtension(path: string): string {
  const parts = path.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

/**
 * Check if file is TypeScript/JavaScript
 */
export function isTypeScriptFile(path: string): boolean {
  const ext = getExtension(path);
  return ['ts', 'tsx', 'mts', 'cts'].includes(ext);
}

export function isJavaScriptFile(path: string): boolean {
  const ext = getExtension(path);
  return ['js', 'jsx', 'mjs', 'cjs'].includes(ext);
}

export function isMarkdownFile(path: string): boolean {
  const ext = getExtension(path);
  return ['md', 'markdown', 'mdx'].includes(ext);
}
