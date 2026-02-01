import { marked } from 'marked';
import type { LlmsTxtSection } from '../types.js';

/**
 * Parse markdown content and extract structure
 */
export function parseMarkdown(content: string): {
  title: string;
  sections: LlmsTxtSection[];
  codeBlocks: Array<{ language: string; code: string }>;
} {
  const tokens = marked.lexer(content);
  const sections: LlmsTxtSection[] = [];
  const codeBlocks: Array<{ language: string; code: string }> = [];
  let title = '';
  let currentSection: string | null = null;
  let currentContent: string[] = [];

  for (const token of tokens) {
    if (token.type === 'heading') {
      // Save previous section
      if (currentSection) {
        sections.push({
          title: currentSection,
          content: currentContent.join('\n').trim(),
          priority: currentSection === 'Overview' ? 0 : 1,
        });
      }

      // Start new section
      if (token.depth === 1) {
        title = token.text;
      } else {
        currentSection = token.text;
        currentContent = [];
      }
    } else if (token.type === 'code') {
      codeBlocks.push({
        language: token.lang || 'text',
        code: token.text,
      });
    } else if (token.type === 'paragraph' || token.type === 'list') {
      if (currentSection) {
        currentContent.push(token.raw);
      }
    }
  }

  // Save last section
  if (currentSection) {
    sections.push({
      title: currentSection,
      content: currentContent.join('\n').trim(),
      priority: currentSection === 'Overview' ? 0 : 1,
    });
  }

  return { title, sections, codeBlocks };
}

/**
 * Extract headings from markdown
 */
export function extractHeadings(content: string): Array<{
  level: number;
  text: string;
  id: string;
}> {
  const tokens = marked.lexer(content);
  const headings: Array<{ level: number; text: string; id: string }> = [];

  for (const token of tokens) {
    if (token.type === 'heading') {
      headings.push({
        level: token.depth,
        text: token.text,
        id: token.text.toLowerCase().replace(/\s+/g, '-'),
      });
    }
  }

  return headings;
}

/**
 * Extract code blocks from markdown
 */
export function extractCodeBlocks(content: string): Array<{
  language: string;
  code: string;
}> {
  const tokens = marked.lexer(content);
  const codeBlocks: Array<{ language: string; code: string }> = [];

  for (const token of tokens) {
    if (token.type === 'code') {
      codeBlocks.push({
        language: token.lang || 'text',
        code: token.text,
      });
    }
  }

  return codeBlocks;
}

/**
 * Create a slug from text (for heading IDs)
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}
